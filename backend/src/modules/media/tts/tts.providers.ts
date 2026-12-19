import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { execFile } from 'child_process';
import { writeFile } from 'fs/promises';
import { join, resolve } from 'path';

export type TtsLanguage = 'en-US' | 'en-GB' | 'bn-BD';

export interface TtsVoice {
  id: string;
  language: TtsLanguage;
  name: string;
}

export interface TtsRequest {
  text: string;
  voice: TtsVoice;
  rate: number; // 0.9 – 1.1
}

/** The pluggable adapter of §5.1: add a provider by implementing these three members. */
export interface TtsProviderAdapter {
  readonly name: string;
  available(): boolean;
  voices(): TtsVoice[];
  /** Writes speech audio into `dir` and returns the file path. */
  synthesize(request: TtsRequest, dir: string): Promise<string>;
}

const xml = (text: string) =>
  text.replace(
    /[<>&"']/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!,
  );

async function save(response: Response, file: string, provider: string) {
  if (!response.ok) throw new Error(`${provider} speech request failed (${response.status})`);
  await writeFile(file, Buffer.from(await response.arrayBuffer()));
  return file;
}

export class AzureTts implements TtsProviderAdapter {
  readonly name = 'azure';
  available = () => !!(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);
  voices = (): TtsVoice[] => [
    { id: 'en-US-JennyNeural', language: 'en-US', name: 'Jenny (female)' },
    { id: 'en-US-GuyNeural', language: 'en-US', name: 'Guy (male)' },
    { id: 'en-GB-SoniaNeural', language: 'en-GB', name: 'Sonia (female)' },
    { id: 'en-GB-RyanNeural', language: 'en-GB', name: 'Ryan (male)' },
    { id: 'bn-BD-NabanitaNeural', language: 'bn-BD', name: 'Nabanita (female)' },
    { id: 'bn-BD-PradeepNeural', language: 'bn-BD', name: 'Pradeep (male)' },
  ];

  async synthesize({ text, voice, rate }: TtsRequest, dir: string) {
    const ssml =
      `<speak version="1.0" xml:lang="${voice.language}"><voice name="${voice.id}">` +
      `<prosody rate="${Math.round((rate - 1) * 100)}%">${xml(text)}</prosody></voice></speak>`;
    const response = await fetch(
      `https://${process.env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`,
      {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': process.env.AZURE_SPEECH_KEY!,
          'Content-Type': 'application/ssml+xml',
          'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3',
        },
        body: ssml,
      },
    );
    return save(response, join(dir, 'speech.mp3'), 'Azure');
  }
}

export class GoogleTts implements TtsProviderAdapter {
  readonly name = 'google';
  available = () => !!process.env.GOOGLE_TTS_API_KEY;
  voices = (): TtsVoice[] => [
    { id: 'en-US-Neural2-F', language: 'en-US', name: 'Neural2 F (female)' },
    { id: 'en-US-Neural2-D', language: 'en-US', name: 'Neural2 D (male)' },
    { id: 'en-GB-Neural2-A', language: 'en-GB', name: 'Neural2 A (female)' },
    { id: 'en-GB-Neural2-B', language: 'en-GB', name: 'Neural2 B (male)' },
    // Google's Bengali voices are published for bn-IN
    { id: 'bn-IN-Wavenet-A', language: 'bn-BD', name: 'Wavenet A, Bengali (female)' },
    { id: 'bn-IN-Wavenet-B', language: 'bn-BD', name: 'Wavenet B, Bengali (male)' },
  ];

  async synthesize({ text, voice, rate }: TtsRequest, dir: string) {
    const response = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': process.env.GOOGLE_TTS_API_KEY! },
      body: JSON.stringify({
        input: { text },
        voice: { languageCode: voice.id.slice(0, 5), name: voice.id },
        audioConfig: { audioEncoding: 'MP3', speakingRate: rate },
      }),
    });
    if (!response.ok) throw new Error(`Google speech request failed (${response.status})`);
    const { audioContent } = (await response.json()) as { audioContent: string };
    const file = join(dir, 'speech.mp3');
    await writeFile(file, Buffer.from(audioContent, 'base64'));
    return file;
  }
}

export class ElevenLabsTts implements TtsProviderAdapter {
  readonly name = 'elevenlabs';
  available = () => !!(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_VOICE_ID);
  voices = (): TtsVoice[] =>
    (['en-US', 'en-GB', 'bn-BD'] as const).map((language) => ({
      id: process.env.ELEVENLABS_VOICE_ID || '',
      language,
      name: 'Configured voice',
    }));

  async synthesize({ text, voice, rate }: TtsRequest, dir: string) {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice.id)}`,
      {
        method: 'POST',
        headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY!, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2', voice_settings: { speed: rate } }),
      },
    );
    return save(response, join(dir, 'speech.mp3'), 'ElevenLabs');
  }
}

/** Free, offline voices built into Windows. English only; meant for development. */
export class WindowsTts implements TtsProviderAdapter {
  readonly name = 'windows';
  available = () => process.platform === 'win32';
  voices = (): TtsVoice[] => [
    { id: 'Microsoft Zira Desktop', language: 'en-US', name: 'Zira (female)' },
    { id: 'Microsoft David Desktop', language: 'en-US', name: 'David (male)' },
  ];

  synthesize({ text, voice, rate }: TtsRequest, dir: string) {
    const textFile = join(dir, 'speech.txt');
    const outFile = join(dir, 'speech.wav');
    const script = resolve(process.cwd(), 'scripts', 'sapi-tts.ps1');
    // SAPI rates run -10..10, where 10 is about three times normal speed
    const sapiRate = Math.round((Math.log(rate) / Math.log(3)) * 10);
    return writeFile(textFile, text, 'utf8').then(
      () =>
        new Promise<string>((done, fail) => {
          execFile(
            'powershell.exe',
            [
              '-NoProfile',
              '-NonInteractive',
              '-ExecutionPolicy',
              'Bypass',
              '-File',
              script,
              '-TextFile',
              textFile,
              '-OutFile',
              outFile,
              '-Voice',
              voice.id,
              '-Rate',
              String(sapiRate),
            ],
            { timeout: 120_000, windowsHide: true },
            (error, _out, stderr) =>
              error ? fail(new Error(`Windows voice failed: ${stderr || error.message}`)) : done(outFile),
          );
        }),
    );
  }
}

@Injectable()
export class TtsService {
  private readonly providers: TtsProviderAdapter[] = [
    new AzureTts(),
    new GoogleTts(),
    new ElevenLabsTts(),
    new WindowsTts(),
  ];

  /** TTS_PROVIDER picks one; otherwise the first that is configured. */
  provider(): TtsProviderAdapter {
    const wanted = process.env.TTS_PROVIDER;
    const provider = this.providers.find((p) => (wanted ? p.name === wanted : true) && p.available());
    if (!provider) {
      throw new UnprocessableEntityException({
        code: 'TTS_NOT_CONFIGURED',
        message: 'No speech service is configured',
      });
    }
    return provider;
  }

  describe() {
    const provider = this.provider();
    return { provider: provider.name, voices: provider.voices() };
  }

  pick(language: TtsLanguage, voiceId?: string) {
    const provider = this.provider();
    const voices = provider.voices().filter((v) => v.language === language);
    const voice = voices.find((v) => v.id === voiceId) ?? (voiceId ? undefined : voices[0]);
    if (!voice) {
      throw new UnprocessableEntityException({
        code: 'TTS_VOICE_UNAVAILABLE',
        message:
          language === 'bn-BD'
            ? 'Bangla speech needs Azure or Google to be configured. Record or upload the narration instead.'
            : `The ${provider.name} speech service has no voice for ${language}`,
      });
    }
    return { provider, voice };
  }
}
