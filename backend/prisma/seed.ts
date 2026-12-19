import 'dotenv/config';
import { PrismaClient, CourseLevel, CourseStatus, LessonKind, QuestionType, AssessmentKind } from '@prisma/client';
import * as bcrypt from 'bcrypt';

// the seed spans every organization, so it uses the connection that bypasses Row-Level Security
const prisma = new PrismaClient({
  datasources: { db: { url: process.env.PLATFORM_DATABASE_URL || process.env.DATABASE_URL } },
});

async function main() {
  console.log('🌱 Starting PROSHIKHON database seed with 10 real enterprise courses...');

  // 1. Roles & Permissions
  const permissionsList = [
    { action: 'create', resource: 'courses', description: 'Create courses' },
    { action: 'read', resource: 'courses', description: 'View courses' },
    { action: 'update', resource: 'courses', description: 'Edit courses' },
    { action: 'delete', resource: 'courses', description: 'Delete courses' },
    { action: 'publish', resource: 'courses', description: 'Publish courses' },
    { action: 'manage', resource: 'users', description: 'Manage platform users' },
    { action: 'manage', resource: 'organizations', description: 'Manage organizations and tenants' },
    { action: 'manage', resource: 'departments', description: 'Manage organization departments' },
    { action: 'grade', resource: 'assessments', description: 'Grade submissions and assessments' },
    { action: 'issue', resource: 'certificates', description: 'Issue completion certificates' },
    { action: 'view', resource: 'reports', description: 'View organizational and platform reports' },
    { action: 'enroll', resource: 'courses', description: 'Enroll in courses' },
  ];

  for (const perm of permissionsList) {
    await prisma.permission.upsert({
      where: { action_resource: { action: perm.action, resource: perm.resource } },
      update: {},
      create: perm,
    });
  }

  const roles = [
    { name: 'platform_admin', label: 'Platform Admin', description: 'Super Administrator with global access' },
    { name: 'org_admin', label: 'Organization Admin', description: 'Admin for an organization tenant' },
    { name: 'hr_manager', label: 'HR/L&D Manager', description: 'HR and Learning & Development manager' },
    { name: 'trainer', label: 'Trainer / Instructor', description: 'Course author and instructor' },
    { name: 'learner', label: 'Learner / Student', description: 'Learner taking courses' },
  ];

  const roleMap: Record<string, string> = {};
  for (const r of roles) {
    const roleRecord = await prisma.role.upsert({
      where: { name: r.name },
      update: { label: r.label, description: r.description },
      create: r,
    });
    roleMap[r.name] = roleRecord.id;
  }

  // 2. All 28 Organizations & Tenants
  const organizationsList = [
    { name: 'Acme Corp', slug: 'acme-corp', plan: 'Enterprise', maxSeats: 1000, usedSeats: 860, customDomain: 'acmecorp.proshikhon.com', contactEmail: 'sarah.khan@acmecorp.com', address: 'Gulshan-2, Dhaka, Bangladesh' },
    { name: 'GlobalTech', slug: 'globaltech', plan: 'Business', maxSeats: 1000, usedSeats: 650, customDomain: 'globaltech.proshikhon.com', contactEmail: 'rahul.mehta@globaltech.io', address: 'Banani, Dhaka' },
    { name: 'InnovateSoft', slug: 'innovatesoft', plan: 'Business', maxSeats: 500, usedSeats: 420, customDomain: 'innovatesoft.proshikhon.com', contactEmail: 'amina@innovatesoft.com', address: 'Dhanmondi, Dhaka' },
    { name: 'BrightLearn', slug: 'brightlearn', plan: 'Growth', maxSeats: 500, usedSeats: 310, customDomain: 'brightlearn.proshikhon.com', contactEmail: 'daniel.kim@brightlearn.edu', address: 'Uttara, Dhaka' },
    { name: 'NextStep Ltd.', slug: 'nextstep-ltd', plan: 'Growth', maxSeats: 500, usedSeats: 280, customDomain: 'nextstep.proshikhon.com', contactEmail: 'fatima.noor@nextstep.co', address: 'Mohakhali DOHS, Dhaka' },
    { name: 'Apex Manufacturing', slug: 'apex-manufacturing', plan: 'Enterprise', maxSeats: 1000, usedSeats: 520, customDomain: 'apexmfg.proshikhon.com', contactEmail: 'j.wilson@apexmfg.com', address: 'Chittagong EPZ' },
    { name: 'CareWell Health', slug: 'carewell-health', plan: 'Business', maxSeats: 500, usedSeats: 360, customDomain: 'carewell.proshikhon.com', contactEmail: 'maria.ali@carewell.org', address: 'Baridhara, Dhaka' },
    { name: 'NovaGen Solutions', slug: 'novagen-solutions', plan: 'Growth', maxSeats: 500, usedSeats: 410, customDomain: 'novagen.proshikhon.com', contactEmail: 'liam.carter@novagen.com', address: 'Kawran Bazar, Dhaka' },
    { name: 'EduBridge', slug: 'edubridge', plan: 'Growth', maxSeats: 500, usedSeats: 390, customDomain: 'edubridge.proshikhon.com', contactEmail: 'sana.malik@edubridge.org', address: 'Mirpur DOHS, Dhaka' },
    { name: 'HealthSync', slug: 'healthsync', plan: 'Business', maxSeats: 500, usedSeats: 290, customDomain: 'healthsync.proshikhon.com', contactEmail: 'ahmed.rizvi@healthsync.io', address: 'Panthapath, Dhaka' },
    { name: 'SkillForge', slug: 'skillforge', plan: 'Starter', maxSeats: 300, usedSeats: 240, customDomain: 'skillforge.proshikhon.com', contactEmail: 'nina.patel@skillforge.com', address: 'Tejgaon, Dhaka' },
    { name: 'QuantumEdge AI', slug: 'quantumedge-ai', plan: 'Enterprise', maxSeats: 1000, usedSeats: 780, customDomain: 'quantumedge.proshikhon.com', contactEmail: 'marcus.vance@quantumedge.ai', address: 'Silicon Tower, Dhaka' },
    { name: 'Zenith Diagnostics', slug: 'zenith-diagnostics', plan: 'Business', maxSeats: 500, usedSeats: 410, customDomain: 'zenith.proshikhon.com', contactEmail: 'elena.rostova@zenith.com', address: 'Shantinagar, Dhaka' },
    { name: 'SteelCraft Industries', slug: 'steelcraft-industries', plan: 'Enterprise', maxSeats: 1000, usedSeats: 890, customDomain: 'steelcraft.proshikhon.com', contactEmail: 'vikram.s@steelcraft.com', address: 'Narayanganj' },
    { name: 'Horizon Academy', slug: 'horizon-academy', plan: 'Starter', maxSeats: 300, usedSeats: 220, customDomain: 'horizon.proshikhon.com', contactEmail: 'grace@horizon.edu', address: 'Badda, Dhaka' },
    { name: 'CyberShield Networks', slug: 'cybershield-networks', plan: 'Enterprise', maxSeats: 800, usedSeats: 640, customDomain: 'cybershield.proshikhon.com', contactEmail: 'david.b@cybershield.net', address: 'Nikunja, Dhaka' },
    { name: 'MedLife Research', slug: 'medlife-research', plan: 'Business', maxSeats: 500, usedSeats: 340, customDomain: 'medlife.proshikhon.com', contactEmail: 'sophia.tan@medlife.org', address: 'Savar, Dhaka' },
    { name: 'Precision Auto Works', slug: 'precision-auto-works', plan: 'Starter', maxSeats: 300, usedSeats: 190, customDomain: 'precisionauto.proshikhon.com', contactEmail: 'carlos.s@precisionauto.com', address: 'Gazipur' },
    { name: 'OmniLearn Global', slug: 'omnilearn-global', plan: 'Enterprise', maxSeats: 1200, usedSeats: 910, customDomain: 'omnilearn.proshikhon.com', contactEmail: 'rachel.green@omnilearn.com', address: 'Gulshan-1, Dhaka' },
    { name: 'DataCore Systems', slug: 'datacore-systems', plan: 'Business', maxSeats: 600, usedSeats: 460, customDomain: 'datacore.proshikhon.com', contactEmail: 'tariq.m@datacore.io', address: 'Bashundhara R/A, Dhaka' },
    { name: 'PulseCare Clinics', slug: 'pulsecare-clinics', plan: 'Starter', maxSeats: 350, usedSeats: 210, customDomain: 'pulsecare.proshikhon.com', contactEmail: 'farzana.kabir@pulsecare.org', address: 'Khulna' },
    { name: 'Vortex Industrial', slug: 'vortex-industrial', plan: 'Business', maxSeats: 750, usedSeats: 480, customDomain: 'vortex.proshikhon.com', contactEmail: 'klaus.meyer@vortex.com', address: 'Sylhet' },
    { name: 'Lumina Edutech', slug: 'lumina-edutech', plan: 'Starter', maxSeats: 250, usedSeats: 150, customDomain: 'lumina.proshikhon.com', contactEmail: 'priya.sharma@lumina.edu', address: 'Rajshahi' },
    { name: 'CloudMatrix Labs', slug: 'cloudmatrix-labs', plan: 'Business', maxSeats: 500, usedSeats: 380, customDomain: 'cloudmatrix.proshikhon.com', contactEmail: 'kevin.zhang@cloudmatrix.com', address: 'Mirpur, Dhaka' },
    { name: 'Desh Group', slug: 'desh-group', plan: 'Starter', maxSeats: 50, usedSeats: 0, customDomain: 'deshgroup.proshikhon.com', contactEmail: 'info@deshgroup.com', address: 'Motijheel C/A, Dhaka' },
    { name: 'Abc LTD', slug: 'abc-ltd', plan: 'Starter', maxSeats: 100, usedSeats: 100, customDomain: 'abcltd.proshikhon.com', contactEmail: 'info@abcltd.com', address: 'Dilkusha, Dhaka' },
    { name: 'Desh IT BD', slug: 'desh-it-bd', plan: 'Business', maxSeats: 200, usedSeats: 0, customDomain: 'deshitbd.proshikhon.com', contactEmail: 'contact@deshitbd.com', address: 'Karwan Bazar, Dhaka' },
    { name: 'Apex CyberSec Ltd.', slug: 'apex-cybersec-ltd', plan: 'Enterprise', maxSeats: 750, usedSeats: 0, customDomain: 'apexcybersec.proshikhon.com', contactEmail: 'security@apexcybersec.com', address: 'Gulshan-2, Dhaka' },
  ];

  const orgMap: Record<string, string> = {};
  for (const orgData of organizationsList) {
    const org = await prisma.organization.upsert({
      where: { slug: orgData.slug },
      update: {
        name: orgData.name,
        plan: orgData.plan,
        maxSeats: orgData.maxSeats,
        usedSeats: orgData.usedSeats,
        customDomain: orgData.customDomain,
        contactEmail: orgData.contactEmail,
        address: orgData.address,
      },
      create: {
        name: orgData.name,
        slug: orgData.slug,
        plan: orgData.plan,
        maxSeats: orgData.maxSeats,
        usedSeats: orgData.usedSeats,
        customDomain: orgData.customDomain,
        contactEmail: orgData.contactEmail,
        address: orgData.address,
        primaryColor: '#1D4ED8',
        secondaryColor: '#0B1B5C',
      },
    });
    orgMap[orgData.slug] = org.id;
  }

  const demoOrg = await prisma.organization.findUniqueOrThrow({ where: { slug: 'acme-corp' } });

  // Departments for major orgs
  const departments = ['Engineering', 'Human Resources', 'Data Science Academy', 'Design & UX', 'Product Management'];
  const deptMap: Record<string, string> = {};
  for (const deptName of departments) {
    const dept = await prisma.department.upsert({
      where: { organizationId_name: { organizationId: demoOrg.id, name: deptName } },
      update: {},
      create: {
        organizationId: demoOrg.id,
        name: deptName,
        code: deptName.substring(0, 3).toUpperCase(),
        description: `${deptName} Department at Acme Corp`,
      },
    });
    deptMap[deptName] = dept.id;
  }

  // 3. Platform Users: Admins, Trainers, and Learners
  const passwordHash = await bcrypt.hash('Demo@1234', 10);

  const usersData = [
    // Platform Admin
    {
      email: 'admin@proshikhon.com',
      fullName: 'Platform Admin',
      phone: '+880 1600 000001',
      location: 'Dhaka, Bangladesh',
      role: 'platform_admin',
      isSuperAdmin: true,
      orgId: null,
      deptId: null,
    },
    // Org Admin
    {
      email: 'hr.manager@acmecorp.com',
      fullName: 'HR-L&D Manager',
      phone: '+880 1900 000002',
      location: 'Dhaka, Bangladesh',
      role: 'org_admin',
      isSuperAdmin: false,
      orgId: orgMap['acme-corp'],
      deptId: deptMap['Human Resources'],
    },
    // Dedicated Trainers
    {
      email: 'ahmad.rahman@example.com',
      fullName: 'Dr. Ahmad Rahman',
      phone: '+880 1800 000003',
      location: 'Dhaka, Bangladesh',
      bio: 'Senior Software Architect and Machine Learning Researcher with 12+ years of enterprise experience.',
      role: 'trainer',
      isSuperAdmin: false,
      orgId: orgMap['acme-corp'],
      deptId: deptMap['Data Science Academy'],
    },
    {
      email: 'nusrat.jahan@example.com',
      fullName: 'Nusrat Jahan',
      phone: '+880 1800 000011',
      location: 'Dhaka, Bangladesh',
      bio: 'Agile Coach and Certified Scrum Master helping distributed engineering teams optimize sprint velocity.',
      role: 'trainer',
      isSuperAdmin: false,
      orgId: orgMap['globaltech'],
      deptId: null,
    },
    {
      email: 'tanvir.hasan@example.com',
      fullName: 'Tanvir Hasan',
      phone: '+880 1800 000012',
      location: 'Dhaka, Bangladesh',
      bio: 'Competitive Programming mentor and author of algorithmic problem solving curricula.',
      role: 'trainer',
      isSuperAdmin: false,
      orgId: orgMap['innovatesoft'],
      deptId: null,
    },
    {
      email: 'ashraful.islam@example.com',
      fullName: 'Ashraful Islam',
      phone: '+880 1800 000013',
      location: 'Dhaka, Bangladesh',
      bio: 'Cross-platform mobile architect specializing in Flutter, Dart, and offline-first reactive systems.',
      role: 'trainer',
      isSuperAdmin: false,
      orgId: orgMap['desh-it-bd'],
      deptId: null,
    },
    {
      email: 'farhana.yeasmin@example.com',
      fullName: 'Farhana Yeasmin',
      phone: '+880 1800 000014',
      location: 'Dhaka, Bangladesh',
      bio: 'Human-Computer Interaction specialist crafting scalable design systems and accessible user interfaces.',
      role: 'trainer',
      isSuperAdmin: false,
      orgId: orgMap['brightlearn'],
      deptId: null,
    },
    {
      email: 'tariq.kazi@example.com',
      fullName: 'Kazi M. Tariq',
      phone: '+880 1800 000015',
      location: 'Dhaka, Bangladesh',
      bio: 'DevOps and Cloud Infrastructure Architect with deep AWS, Kubernetes, and Terraform expertise.',
      role: 'trainer',
      isSuperAdmin: false,
      orgId: orgMap['cloudmatrix-labs'],
      deptId: null,
    },
    {
      email: 'mahmudul.hasan@example.com',
      fullName: 'Mahmudul Hasan',
      phone: '+880 1800 000016',
      location: 'Dhaka, Bangladesh',
      bio: 'Information security consultant specializing in threat modeling, pen-testing, and compliance.',
      role: 'trainer',
      isSuperAdmin: false,
      orgId: orgMap['apex-cybersec-ltd'],
      deptId: null,
    },
    // Real Learners
    {
      email: 'niloy.debnath@example.com',
      fullName: 'Niloy Debnath',
      phone: '+880 1700 000004',
      location: 'Dhaka, Bangladesh',
      bio: 'Enterprise Full-Stack Developer focused on high-throughput microservices.',
      role: 'learner',
      isSuperAdmin: false,
      orgId: orgMap['acme-corp'],
      deptId: deptMap['Engineering'],
    },
    {
      email: 'ashraful178@gmail.com',
      fullName: 'Ashraful Alam',
      phone: '+880 1712 345678',
      location: 'Dhaka, Bangladesh',
      bio: 'Software Engineering professional expanding skills in AI and Cloud Architecture.',
      role: 'learner',
      isSuperAdmin: false,
      orgId: orgMap['desh-it-bd'],
      deptId: null,
    },
    {
      email: 'demo@proshikhon.com',
      fullName: 'Mobile Demo Learner',
      phone: '+880 1700 000005',
      location: 'Dhaka, Bangladesh',
      bio: 'Dedicated learner account for mobile test automation.',
      role: 'learner',
      isSuperAdmin: false,
      orgId: orgMap['acme-corp'],
      deptId: deptMap['Engineering'],
    },
    {
      email: 'sultana.razia@example.com',
      fullName: 'Sultana Razia',
      phone: '+880 1700 000021',
      location: 'Dhaka, Bangladesh',
      bio: 'Data Analyst mastering Python, Data Science, and Machine Learning workflows.',
      role: 'learner',
      isSuperAdmin: false,
      orgId: orgMap['carewell-health'],
      deptId: null,
    },
    {
      email: 'farhan.akhtar@example.com',
      fullName: 'Farhan Akhtar',
      phone: '+880 1700 000022',
      location: 'Dhaka, Bangladesh',
      bio: 'Junior Developer building responsive web interfaces and mobile applications.',
      role: 'learner',
      isSuperAdmin: false,
      orgId: orgMap['brightlearn'],
      deptId: null,
    },
    {
      email: 'tanima.chowdhury@example.com',
      fullName: 'Tanima Chowdhury',
      phone: '+880 1700 000023',
      location: 'Dhaka, Bangladesh',
      bio: 'Project Manager adopting Agile, Scrum, and cross-functional leadership frameworks.',
      role: 'learner',
      isSuperAdmin: false,
      orgId: orgMap['nextstep-ltd'],
      deptId: null,
    },
  ];

  const userMap: Record<string, string> = {};
  for (const u of usersData) {
    const userRecord = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        fullName: u.fullName,
        phone: u.phone,
        location: u.location,
        bio: u.bio || '',
        isSuperAdmin: u.isSuperAdmin,
        emailVerified: true,
      },
      create: {
        email: u.email,
        passwordHash,
        fullName: u.fullName,
        phone: u.phone,
        location: u.location,
        bio: u.bio || '',
        isSuperAdmin: u.isSuperAdmin,
        emailVerified: true,
      },
    });
    userMap[u.email] = userRecord.id;

    await prisma.userRole.upsert({
      where: {
        userId_roleId_organizationId: {
          userId: userRecord.id,
          roleId: roleMap[u.role],
          organizationId: u.orgId || '',
        },
      },
      update: {},
      create: {
        userId: userRecord.id,
        roleId: roleMap[u.role],
        organizationId: u.orgId || null,
      },
    });

    if (u.orgId) {
      await prisma.organizationMembership.upsert({
        where: {
          organizationId_userId: {
            organizationId: u.orgId,
            userId: userRecord.id,
          },
        },
        update: { role: u.role, departmentId: u.deptId },
        create: {
          organizationId: u.orgId,
          userId: userRecord.id,
          departmentId: u.deptId,
          role: u.role,
        },
      });
    }

    await prisma.accountSetting.upsert({
      where: { userId: userRecord.id },
      update: {},
      create: {
        userId: userRecord.id,
        language: 'en',
        timezone: 'Asia/Dhaka',
        theme: 'light',
        emailNotifications: true,
      },
    });
  }

  // 4. Course Categories
  const categories = [
    { name: 'Web Development', slug: 'web-development', icon: 'code', description: 'Modern frontend, backend, and full-stack engineering' },
    { name: 'Programming & CS', slug: 'programming', icon: 'terminal', description: 'Core languages, data structures, and algorithms' },
    { name: 'Data Science & AI', slug: 'data-science-ai', icon: 'cpu', description: 'Artificial Intelligence, Machine Learning, and Big Data' },
    { name: 'Cloud & DevOps', slug: 'cloud-devops', icon: 'cloud', description: 'AWS, Docker, Kubernetes, CI/CD, and Microservices' },
    { name: 'UI/UX Design', slug: 'ui-ux-design', icon: 'palette', description: 'Product design, design systems, and wireframing' },
    { name: 'Cybersecurity', slug: 'cybersecurity', icon: 'shield', description: 'Information security, compliance, and threat mitigation' },
    { name: 'Leadership & Management', slug: 'leadership', icon: 'briefcase', description: 'Executive leadership, strategy, and team coaching' },
    { name: 'Mobile Development', slug: 'mobile-development', icon: 'smartphone', description: 'iOS, Android, Flutter, and cross-platform apps' },
  ];

  const catMap: Record<string, string> = {};
  for (const cat of categories) {
    const c = await prisma.courseCategory.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
    catMap[cat.slug] = c.id;
  }

  const trainerId = userMap['ahmad.rahman@example.com'];

  // 5. Ten Real Enterprise Courses Definitions
  const realCourses = [
    {
      title: 'Web Development Fundamentals',
      subtitle: 'HTML5, CSS3, Modern JavaScript ES6+, Responsive Design & DOM APIs',
      slug: 'web-development-fundamentals',
      categorySlug: 'web-development',
      level: CourseLevel.BEGINNER,
      hours: 12.0,
      durationLabel: '12 Hours',
      rating: 4.9,
      reviewsCount: 42,
      enrolledLearners: 215,
      coverArt: 'webdev',
      summary: 'Master the essentials of the modern web platform from layout algorithms to asynchronous JavaScript and responsive interfaces.',
      about: 'A comprehensive, industry-aligned foundational course designed for engineering teams. Covers modern standards, accessibility (WCAG), performance optimization, and practical DOM scripting.',
      requirements: ['Basic computer proficiency', 'A modern web browser', 'VS Code installed'],
      learnObjectives: [
        'Build semantic and accessible HTML5 documents',
        'Create responsive layouts using Flexbox and CSS Grid',
        'Master asynchronous JavaScript (Promises, Async/Await, Fetch API)',
        'Debug and profile web performance in Chrome DevTools',
      ],
      modules: [
        {
          moduleNumber: 1,
          title: 'Semantic HTML5 & Document Structure',
          subtitle: 'Core tags, SEO principles, and accessibility standards',
          estimatedHours: 4.0,
          art: 'doc',
          lessons: [
            {
              lessonNumber: '1.1',
              title: 'Introduction to HTML5 & Document Hierarchy',
              subtitle: 'Understanding DOM trees, head, and semantic sections',
              kind: LessonKind.VIDEO,
              durationMinutes: 20,
              durationLabel: '20 min',
              videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
              about: 'Deep dive into DOCTYPE, metadata, header, nav, main, section, article, and footer semantics.',
            },
            {
              lessonNumber: '1.2',
              title: 'Accessible Forms & Client-Side Validation',
              subtitle: 'Building user-friendly forms with HTML5 constraints',
              kind: LessonKind.READING,
              durationMinutes: 15,
              durationLabel: '15 min',
              about: 'Master input types, attributes, fieldsets, labels, and browser validation rules.',
            },
          ],
        },
        {
          moduleNumber: 2,
          title: 'Modern CSS3 Layouts & Responsive Design',
          subtitle: 'Flexbox, Grid, Media Queries, and CSS Variables',
          estimatedHours: 4.0,
          art: 'flow',
          lessons: [
            {
              lessonNumber: '2.1',
              title: 'Mastering Flexbox & Alignment',
              subtitle: '1D Layouts for navigation bars, cards, and toolbars',
              kind: LessonKind.VIDEO,
              durationMinutes: 25,
              durationLabel: '25 min',
              videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
              about: 'Learn justify-content, align-items, flex-direction, and responsive wrapping.',
            },
            {
              lessonNumber: '2.2',
              title: 'CSS Grid Architecture for Web Apps',
              subtitle: '2D Layouts, grid areas, and template columns',
              kind: LessonKind.READING,
              durationMinutes: 20,
              durationLabel: '20 min',
              about: 'Construct complex application dashboards with auto-fit and minmax formulas.',
            },
          ],
        },
      ],
      quiz: {
        title: 'Web Fundamentals Certification Exam',
        description: 'Verify your understanding of modern HTML5 semantics and CSS layout engines.',
        timeLimitMinutes: 20,
        passingPercent: 70,
        questions: [
          {
            prompt: 'Which HTML5 element represents the primary content of the body in a document?',
            options: [
              { text: '<main>', isCorrect: true },
              { text: '<content>', isCorrect: false },
              { text: '<section>', isCorrect: false },
              { text: '<div>', isCorrect: false },
            ],
            points: 10,
          },
          {
            prompt: 'In CSS Flexbox, which property defines how flex items align along the cross axis?',
            options: [
              { text: 'align-items', isCorrect: true },
              { text: 'justify-content', isCorrect: false },
              { text: 'flex-direction', isCorrect: false },
              { text: 'align-self', isCorrect: false },
            ],
            points: 10,
          },
        ],
      },
    },
    {
      title: 'Programming with Python for Enterprise',
      subtitle: 'Core Syntax, Object-Oriented Design, Automation, and Testing',
      slug: 'programming-with-python',
      categorySlug: 'programming',
      level: CourseLevel.BEGINNER,
      hours: 15.0,
      durationLabel: '15 Hours',
      rating: 4.9,
      reviewsCount: 56,
      enrolledLearners: 340,
      coverArt: 'python',
      summary: 'From basic scripting to enterprise OOP patterns, learn clean Pythonic code for production workflows.',
      about: 'Designed for engineers transitioning to Python. Covers data models, generators, context managers, type hints, virtual environments, and PyTest suites.',
      requirements: ['Basic programming logic', 'Python 3.11+ installed'],
      learnObjectives: [
        'Write clean, readable Python code adhering to PEP 8 standards',
        'Implement OOP designs with inheritance, composition, and dataclasses',
        'Handle errors, file streams, and JSON serialization gracefully',
        'Write automated unit and integration tests using PyTest',
      ],
      modules: [
        {
          moduleNumber: 1,
          title: 'Python Essentials & Data Structures',
          subtitle: 'Lists, Tuples, Dictionaries, and Sets',
          estimatedHours: 5.0,
          art: 'code',
          lessons: [
            {
              lessonNumber: '1.1',
              title: 'Pythonic Syntax & Built-in Collections',
              subtitle: 'Comprehensions, unpacking, and slicing',
              kind: LessonKind.VIDEO,
              durationMinutes: 22,
              durationLabel: '22 min',
              videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
              about: 'Master list/dict comprehensions, zip, and enumerate.',
            },
          ],
        },
        {
          moduleNumber: 2,
          title: 'OOP & Error Handling',
          subtitle: 'Classes, dunder methods, and exceptions',
          estimatedHours: 5.0,
          art: 'stack',
          lessons: [
            {
              lessonNumber: '2.1',
              title: 'Class Design & Polymorphism',
              subtitle: 'Encapsulation and custom context managers',
              kind: LessonKind.READING,
              durationMinutes: 20,
              durationLabel: '20 min',
              about: 'Building clean object hierarchies with abstract base classes.',
            },
          ],
        },
      ],
      quiz: {
        title: 'Python Proficiency Assessment',
        description: 'Test your understanding of Python idioms, data models, and OOP.',
        timeLimitMinutes: 15,
        passingPercent: 75,
        questions: [
          {
            prompt: 'Which built-in Python data type is immutable?',
            options: [
              { text: 'tuple', isCorrect: true },
              { text: 'list', isCorrect: false },
              { text: 'dict', isCorrect: false },
              { text: 'set', isCorrect: false },
            ],
            points: 10,
          },
        ],
      },
    },
    {
      title: 'Enterprise Artificial Intelligence & Machine Learning',
      subtitle: 'Supervised Learning, Neural Networks, Large Language Models & Prompt Engineering',
      slug: 'artificial-intelligence-basics',
      categorySlug: 'data-science-ai',
      level: CourseLevel.INTERMEDIATE,
      hours: 18.0,
      durationLabel: '18 Hours',
      rating: 4.8,
      reviewsCount: 39,
      enrolledLearners: 180,
      coverArt: 'ai',
      summary: 'Practical enterprise AI: predictive modeling, transformer architectures, and generative AI integrations.',
      about: 'Learn how to apply modern ML and generative AI algorithms in enterprise software. Covers feature engineering, model training, evaluation metrics, and API integration with LLMs.',
      requirements: ['Basic Python programming', 'Introductory linear algebra and statistics'],
      learnObjectives: [
        'Understand supervised and unsupervised machine learning pipelines',
        'Train regression and classification models using Scikit-Learn',
        'Grasp transformer architectures and fine-tuning mechanics',
        'Integrate Generative AI APIs into real-world business workflows',
      ],
      modules: [
        {
          moduleNumber: 1,
          title: 'Foundations of Machine Learning',
          subtitle: 'Feature engineering, training splits, and loss functions',
          estimatedHours: 6.0,
          art: 'chart',
          lessons: [
            {
              lessonNumber: '1.1',
              title: 'Supervised Learning Workflow',
              subtitle: 'Data prep, model selection, and cross-validation',
              kind: LessonKind.VIDEO,
              durationMinutes: 30,
              durationLabel: '30 min',
              videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
              about: 'From raw tabular data to clean feature vectors.',
            },
          ],
        },
      ],
      quiz: {
        title: 'Machine Learning Fundamentals Quiz',
        description: 'Evaluate core machine learning concepts and metrics.',
        timeLimitMinutes: 15,
        passingPercent: 70,
        questions: [
          {
            prompt: 'Which metric is most appropriate for evaluating an imbalanced classification model?',
            options: [
              { text: 'F1-Score / PR-AUC', isCorrect: true },
              { text: 'Raw Accuracy', isCorrect: false },
              { text: 'Mean Squared Error', isCorrect: false },
              { text: 'R-Squared', isCorrect: false },
            ],
            points: 10,
          },
        ],
      },
    },
    {
      title: 'Cloud Architecture & DevOps with AWS & Docker',
      subtitle: 'Containerization, CI/CD Pipelines, Microservices, and Cloud Security',
      slug: 'cloud-architecture-devops',
      categorySlug: 'cloud-devops',
      level: CourseLevel.INTERMEDIATE,
      hours: 16.0,
      durationLabel: '16 Hours',
      rating: 4.9,
      reviewsCount: 48,
      enrolledLearners: 290,
      coverArt: 'gears',
      summary: 'Automate deployments, orchestrate containers, and architect scalable AWS cloud infrastructure.',
      about: 'A hands-on guide for software engineers and DevOps practitioners. Build Docker images, write GitHub Actions workflows, provision AWS VPC/ECS services, and configure monitoring.',
      requirements: ['Basic Linux terminal usage', 'Understanding of client-server networking'],
      learnObjectives: [
        'Containerize multi-tier web applications with Docker and Compose',
        'Design automated CI/CD pipelines with GitHub Actions',
        'Deploy scalable container workloads to AWS ECS / Fargate',
        'Implement cloud security best practices and IAM least-privilege policies',
      ],
      modules: [
        {
          moduleNumber: 1,
          title: 'Docker & Containerization Mastery',
          subtitle: 'Multi-stage builds, networking, and volume persistence',
          estimatedHours: 5.0,
          art: 'stack',
          lessons: [
            {
              lessonNumber: '1.1',
              title: 'Creating Production Dockerfiles',
              subtitle: 'Layer caching, security, and minimal base images',
              kind: LessonKind.VIDEO,
              durationMinutes: 24,
              durationLabel: '24 min',
              videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
              about: 'Writing efficient, lightweight containers using Alpine and non-root users.',
            },
          ],
        },
      ],
      quiz: {
        title: 'Docker & Cloud Deployment Check',
        description: 'Verify your containerization and cloud orchestration skills.',
        timeLimitMinutes: 15,
        passingPercent: 70,
        questions: [
          {
            prompt: 'What is the primary benefit of multi-stage Docker builds?',
            options: [
              { text: 'Significantly smaller production image size by separating build tools', isCorrect: true },
              { text: 'Allowing multiple operating systems in one container', isCorrect: false },
              { text: 'Automating database backups during build', isCorrect: false },
            ],
            points: 10,
          },
        ],
      },
    },
    {
      title: 'Modern UI/UX Design & Design Systems',
      subtitle: 'User Research, Figma Prototyping, Usability Testing, and Accessible Interfaces',
      slug: 'ui-ux-design-principles',
      categorySlug: 'ui-ux-design',
      level: CourseLevel.BEGINNER,
      hours: 14.0,
      durationLabel: '14 Hours',
      rating: 4.9,
      reviewsCount: 52,
      enrolledLearners: 310,
      coverArt: 'uiux',
      summary: 'Create intuitive, user-centered digital products from research to Figma interactive prototypes.',
      about: 'Master the user experience design process. Conduct user interviews, construct wireframes, build scalable Figma component libraries, and validate designs with user testing.',
      requirements: ['No prior design experience required', 'Free Figma account'],
      learnObjectives: [
        'Conduct generative user research and synthesize empathy maps',
        'Construct interactive wireframes and high-fidelity Figma components',
        'Apply color theory, typography scales, and 8pt spatial grids',
        'Design accessible interfaces compliant with WCAG 2.1 AA standards',
      ],
      modules: [
        {
          moduleNumber: 1,
          title: 'Design Thinking & Information Architecture',
          subtitle: 'User journey mapping, wireframing, and content layout',
          estimatedHours: 4.0,
          art: 'flow',
          lessons: [
            {
              lessonNumber: '1.1',
              title: 'Foundations of Information Hierarchy',
              subtitle: 'Guiding user attention through visual weight',
              kind: LessonKind.VIDEO,
              durationMinutes: 20,
              durationLabel: '20 min',
              videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
              about: 'Using spacing, contrast, and font scales to clarify navigation.',
            },
          ],
        },
      ],
      quiz: {
        title: 'UI/UX Fundamentals Quiz',
        description: 'Evaluate your grasp of visual hierarchy and design systems.',
        timeLimitMinutes: 15,
        passingPercent: 70,
        questions: [
          {
            prompt: 'What does the 8pt grid system primarily help achieve in UI design?',
            options: [
              { text: 'Consistent visual rhythm and alignment across different screen sizes', isCorrect: true },
              { text: 'Faster image download speeds', isCorrect: false },
              { text: 'Automatic color palette generation', isCorrect: false },
            ],
            points: 10,
          },
        ],
      },
    },
    {
      title: 'Cybersecurity & Data Privacy Compliance',
      subtitle: 'Threat Modeling, Network Defense, OWASP Top 10, and GDPR Compliance',
      slug: 'cybersecurity-data-privacy',
      categorySlug: 'cybersecurity',
      level: CourseLevel.INTERMEDIATE,
      hours: 12.0,
      durationLabel: '12 Hours',
      rating: 4.8,
      reviewsCount: 31,
      enrolledLearners: 160,
      coverArt: 'database',
      summary: 'Protect enterprise infrastructure, mitigate web vulnerabilities, and ensure data privacy compliance.',
      about: 'Essential security training for IT and engineering professionals. Covers penetration testing fundamentals, encryption algorithms, identity federation, and regulatory requirements.',
      requirements: ['Understanding of HTTP protocol and web applications'],
      learnObjectives: [
        'Identify and mitigate OWASP Top 10 web vulnerabilities',
        'Implement robust authentication, authorization, and encryption',
        'Navigate GDPR, ISO 27001, and SOC 2 compliance frameworks',
        'Execute security incident response and threat remediation',
      ],
      modules: [
        {
          moduleNumber: 1,
          title: 'Web Application Security & OWASP Top 10',
          subtitle: 'Injection, XSS, CSRF, and broken access controls',
          estimatedHours: 4.0,
          art: 'braces',
          lessons: [
            {
              lessonNumber: '1.1',
              title: 'Preventing Injection & SQL Attacks',
              subtitle: 'Parameterized queries and input sanitization',
              kind: LessonKind.VIDEO,
              durationMinutes: 25,
              durationLabel: '25 min',
              videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
              about: 'Understanding how attackers exploit unvalidated user inputs.',
            },
          ],
        },
      ],
      quiz: {
        title: 'Cybersecurity Principles Exam',
        description: 'Test your understanding of application defense and encryption.',
        timeLimitMinutes: 20,
        passingPercent: 75,
        questions: [
          {
            prompt: 'What is the most effective defense against SQL Injection vulnerabilities?',
            options: [
              { text: 'Parameterized queries / Prepared statements', isCorrect: true },
              { text: 'Client-side input validation', isCorrect: false },
              { text: 'Disabling HTTPS cookies', isCorrect: false },
            ],
            points: 10,
          },
        ],
      },
    },
    {
      title: 'Strategic Leadership & Executive Decision Making',
      subtitle: 'High-Performance Teams, Strategic Alignment, Change Management & Coaching',
      slug: 'strategic-leadership-management',
      categorySlug: 'leadership',
      level: CourseLevel.ADVANCED,
      hours: 10.0,
      durationLabel: '10 Hours',
      rating: 4.9,
      reviewsCount: 45,
      enrolledLearners: 220,
      coverArt: 'project',
      summary: 'Transform from a manager into an inspirational organizational leader driving business impact.',
      about: 'Designed for engineering managers, directors, and emerging corporate leaders. Learn communication frameworks, conflict resolution, strategic prioritization, and mentorship.',
      requirements: ['Experience managing teams or leading projects'],
      learnObjectives: [
        'Foster high-trust, psychologically safe team environments',
        'Lead organizations through digital and operational transitions',
        'Align department goals with broad corporate strategic vision',
        'Master executive negotiation and cross-functional communication',
      ],
      modules: [
        {
          moduleNumber: 1,
          title: 'Foundations of Executive Leadership',
          subtitle: 'Vision setting, emotional intelligence, and team dynamics',
          estimatedHours: 4.0,
          art: 'rocket',
          lessons: [
            {
              lessonNumber: '1.1',
              title: 'Building Psychological Safety',
              subtitle: 'Unlocking innovation and candid feedback',
              kind: LessonKind.READING,
              durationMinutes: 20,
              durationLabel: '20 min',
              about: 'How psychological safety correlates with business performance.',
            },
          ],
        },
      ],
      quiz: {
        title: 'Leadership Strategy Assessment',
        description: 'Assess key competencies in organizational coaching and vision alignment.',
        timeLimitMinutes: 15,
        passingPercent: 70,
        questions: [
          {
            prompt: 'Which leadership behavior most directly encourages innovation and risk-taking?',
            options: [
              { text: 'Fostering psychological safety and treating failures as learning opportunities', isCorrect: true },
              { text: 'Strict micromanagement of daily tasks', isCorrect: false },
              { text: 'Enforcing top-down decision making without consultation', isCorrect: false },
            ],
            points: 10,
          },
        ],
      },
    },
    {
      title: 'Agile Project Management & Scrum Mastery',
      subtitle: 'Sprint Planning, Kanban, Backlog Grooming, Jira Workflows & Retrospectives',
      slug: 'agile-project-management',
      categorySlug: 'leadership',
      level: CourseLevel.BEGINNER,
      hours: 10.0,
      durationLabel: '10 Hours',
      rating: 4.8,
      reviewsCount: 50,
      enrolledLearners: 275,
      coverArt: 'green',
      summary: 'Deliver software predictably and adaptively using industry-standard Scrum and Kanban methodologies.',
      about: 'Master Agile delivery ceremonies. Learn backlog estimation, burndown tracking, sprint goal definition, and continuous workflow improvement.',
      requirements: ['Basic familiarity with software delivery projects'],
      learnObjectives: [
        'Facilitate daily standups, sprint reviews, and retrospective ceremonies',
        'Manage product backlogs with story point estimations and user stories',
        'Configure agile boards in Jira and linear tracking tools',
        'Remove team delivery impediments and track sprint velocity',
      ],
      modules: [
        {
          moduleNumber: 1,
          title: 'The Scrum Framework & Artifacts',
          subtitle: 'Roles, ceremonies, and time-boxed delivery',
          estimatedHours: 4.0,
          art: 'flow',
          lessons: [
            {
              lessonNumber: '1.1',
              title: 'Scrum Roles & Accountabilities',
              subtitle: 'Product Owner, Scrum Master, and Developers',
              kind: LessonKind.VIDEO,
              durationMinutes: 18,
              durationLabel: '18 min',
              videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
              about: 'Understanding distinct accountabilities within an Agile team.',
            },
          ],
        },
      ],
      quiz: {
        title: 'Scrum Master Certification Prep',
        description: 'Test your grasp of Scrum ceremonies, velocity, and backlog grooming.',
        timeLimitMinutes: 15,
        passingPercent: 75,
        questions: [
          {
            prompt: 'Who is solely responsible for prioritizing the Product Backlog in Scrum?',
            options: [
              { text: 'Product Owner', isCorrect: true },
              { text: 'Scrum Master', isCorrect: false },
              { text: 'Engineering Lead', isCorrect: false },
              { text: 'Project Manager', isCorrect: false },
            ],
            points: 10,
          },
        ],
      },
    },
    {
      title: 'Data Structures, Algorithms & Problem Solving',
      subtitle: 'Arrays, Hash Tables, Trees, Graphs, Dynamic Programming & Big-O Optimization',
      slug: 'data-structures-and-algorithms',
      categorySlug: 'programming',
      level: CourseLevel.ADVANCED,
      hours: 20.0,
      durationLabel: '20 Hours',
      rating: 4.9,
      reviewsCount: 64,
      enrolledLearners: 390,
      coverArt: 'dsa',
      summary: 'Sharpen your engineering problem solving and ace technical interviews with algorithmic mastery.',
      about: 'Comprehensive study of fundamental computer science data structures and algorithms. Analyze time and space complexity, recursion, graph traversals, and dynamic programming.',
      requirements: ['Proficiency in at least one language (JavaScript, Python, Java, or C++)'],
      learnObjectives: [
        'Analyze computational complexity using Big-O notation',
        'Implement and traverse binary search trees and weighted graphs',
        'Solve complex optimization problems with Dynamic Programming',
        'Master sorting algorithms and hash map collision resolutions',
      ],
      modules: [
        {
          moduleNumber: 1,
          title: 'Big-O Analysis & Linear Structures',
          subtitle: 'Arrays, Linked Lists, Stacks, and Queues',
          estimatedHours: 6.0,
          art: 'braces',
          lessons: [
            {
              lessonNumber: '1.1',
              title: 'Understanding Asymptotic Time Complexity',
              subtitle: 'Best, average, and worst-case performance',
              kind: LessonKind.VIDEO,
              durationMinutes: 28,
              durationLabel: '28 min',
              videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
              about: 'Deep dive into constant, logarithmic, linear, and quadratic growth.',
            },
          ],
        },
      ],
      quiz: {
        title: 'Algorithms & Complexity Exam',
        description: 'Evaluate your Big-O analysis and data structure mechanics.',
        timeLimitMinutes: 20,
        passingPercent: 75,
        questions: [
          {
            prompt: 'What is the average time complexity of lookups in a well-balanced Hash Table?',
            options: [
              { text: 'O(1)', isCorrect: true },
              { text: 'O(log n)', isCorrect: false },
              { text: 'O(n)', isCorrect: false },
              { text: 'O(n log n)', isCorrect: false },
            ],
            points: 10,
          },
        ],
      },
    },
    {
      title: 'Cross-Platform Mobile App Development with Flutter',
      subtitle: 'Dart, Riverpod State Management, Clean Architecture, REST APIs & Offline Storage',
      slug: 'flutter-mobile-app-development',
      categorySlug: 'mobile-development',
      level: CourseLevel.INTERMEDIATE,
      hours: 16.0,
      durationLabel: '16 Hours',
      rating: 4.9,
      reviewsCount: 58,
      enrolledLearners: 310,
      coverArt: 'green',
      summary: 'Build high-performance, beautiful native apps for iOS and Android from a single codebase.',
      about: 'Learn production-grade Flutter development. Master Dart 3 features, widget lifecycles, Riverpod asynchronous state management, repository patterns, Hive local caching, and REST integrations.',
      requirements: ['Basic object-oriented programming knowledge', 'Flutter SDK installed'],
      learnObjectives: [
        'Construct pixel-faithful user interfaces with Flutter widgets',
        'Architect scalable applications using Riverpod and Clean Architecture',
        'Cache offline data and synchronize with backend REST APIs',
        'Deploy cross-platform applications to Google Play and Apple App Store',
      ],
      modules: [
        {
          moduleNumber: 1,
          title: 'Flutter UI Composition & Widget Tree',
          subtitle: 'Stateless, Stateful, LayoutBuilder, and Themes',
          estimatedHours: 5.0,
          art: 'rocket',
          lessons: [
            {
              lessonNumber: '1.1',
              title: 'Widget Architecture & Composition',
              subtitle: 'Building responsive screen layouts',
              kind: LessonKind.VIDEO,
              durationMinutes: 26,
              durationLabel: '26 min',
              videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4',
              about: 'Understanding how Flutter renders declarative widget trees into native pixels.',
            },
          ],
        },
      ],
      quiz: {
        title: 'Flutter & Dart Mastery Assessment',
        description: 'Verify your understanding of Flutter widget architecture and state management.',
        timeLimitMinutes: 15,
        passingPercent: 70,
        questions: [
          {
            prompt: 'In Flutter, which widget is best suited for lazily rendering large or infinite lists?',
            options: [
              { text: 'ListView.builder', isCorrect: true },
              { text: 'Column', isCorrect: false },
              { text: 'SingleChildScrollView', isCorrect: false },
              { text: 'Stack', isCorrect: false },
            ],
            points: 10,
          },
        ],
      },
    },
  ];

  console.log(`⏳ Seeding ${realCourses.length} real enterprise courses...`);

  const createdCourses = [];
  for (const cData of realCourses) {
    const instructorBySlug: Record<string, string> = {
      'web-development-fundamentals': 'ahmad.rahman@example.com',
      'programming-with-python': 'ahmad.rahman@example.com',
      'artificial-intelligence-basics': 'ahmad.rahman@example.com',
      'cloud-architecture-devops': 'tariq.kazi@example.com',
      'ui-ux-design-principles': 'farhana.yeasmin@example.com',
      'cybersecurity-data-privacy': 'mahmudul.hasan@example.com',
      'strategic-leadership-management': 'ahmad.rahman@example.com',
      'agile-project-management': 'nusrat.jahan@example.com',
      'data-structures-and-algorithms': 'tanvir.hasan@example.com',
      'flutter-mobile-app-development': 'ashraful.islam@example.com',
    };
    const courseTrainerId = userMap[instructorBySlug[cData.slug]] || trainerId;

    const course = await prisma.course.upsert({
      where: { slug: cData.slug },
      update: {
        title: cData.title,
        subtitle: cData.subtitle,
        summary: cData.summary,
        about: cData.about,
        level: cData.level,
        hours: cData.hours,
        durationLabel: cData.durationLabel,
        rating: cData.rating,
        reviewsCount: cData.reviewsCount,
        enrolledLearners: cData.enrolledLearners,
        coverArt: cData.coverArt,
        instructorId: courseTrainerId,
        requirementsJson: cData.requirements as any,
        learnObjectivesJson: cData.learnObjectives as any,
        status: CourseStatus.PUBLISHED,
        isPublic: true,
        isRecommended: true,
      },
      create: {
        title: cData.title,
        subtitle: cData.subtitle,
        slug: cData.slug,
        categoryId: catMap[cData.categorySlug],
        organizationId: demoOrg.id,
        instructorId: courseTrainerId,
        summary: cData.summary,
        about: cData.about,
        level: cData.level,
        hours: cData.hours,
        durationLabel: cData.durationLabel,
        rating: cData.rating,
        reviewsCount: cData.reviewsCount,
        enrolledLearners: cData.enrolledLearners,
        coverArt: cData.coverArt,
        status: CourseStatus.PUBLISHED,
        isPublic: true,
        isRecommended: true,
        passingScore: 70,
        requirementsJson: cData.requirements as any,
        learnObjectivesJson: cData.learnObjectives as any,
      },
    });

    createdCourses.push(course);

    // Seed Modules & Lessons
    for (const mData of cData.modules) {
      const module = await prisma.courseModule.upsert({
        where: {
          courseId_courseVersion_moduleNumber: { courseId: course.id, courseVersion: 1, moduleNumber: mData.moduleNumber },
        },
        update: {
          title: mData.title,
          subtitle: mData.subtitle,
          estimatedHours: mData.estimatedHours,
          art: mData.art,
        },
        create: {
          courseId: course.id,
          moduleNumber: mData.moduleNumber,
          title: mData.title,
          subtitle: mData.subtitle,
          estimatedHours: mData.estimatedHours,
          art: mData.art,
          position: mData.moduleNumber,
        },
      });

      for (const lData of mData.lessons) {
        const existingLesson = await prisma.lesson.findFirst({
          where: { moduleId: module.id, lessonNumber: lData.lessonNumber },
        });

        if (!existingLesson) {
          await prisma.lesson.create({
            data: {
              moduleId: module.id,
              title: lData.title,
              subtitle: lData.subtitle,
              lessonNumber: lData.lessonNumber,
              kind: lData.kind,
              durationMinutes: lData.durationMinutes,
              durationLabel: lData.durationLabel,
              about: lData.about,
              videoUrl: (lData as any).videoUrl || null,
              position: 1,
            },
          });
        }
      }
    }

    // Seed Quiz
    if (cData.quiz) {
      const existingAssessment = await prisma.assessment.findFirst({
        where: { courseId: course.id, title: cData.quiz.title },
      });

      if (!existingAssessment) {
        await prisma.assessment.create({
          data: {
            courseId: course.id,
            title: cData.quiz.title,
            description: cData.quiz.description,
            kind: AssessmentKind.QUIZ,
            timeLimitMinutes: cData.quiz.timeLimitMinutes,
            passingPercent: cData.quiz.passingPercent,
            maxAttempts: 3,
            totalPoints: cData.quiz.questions.length * 10,
            questions: {
              create: cData.quiz.questions.map((q, idx) => ({
                prompt: q.prompt,
                questionType: QuestionType.SINGLE_CHOICE,
                points: q.points,
                position: idx + 1,
                options: {
                  create: q.options.map((opt, optIdx) => ({
                    text: opt.text,
                    isCorrect: opt.isCorrect,
                    position: optIdx + 1,
                  })),
                },
              })),
            },
          },
        });
      }
    }
  }

  // 6. Enrollments and Real Progress for Learners across multiple courses
  const learnersToEnroll = [
    { email: 'niloy.debnath@example.com', name: 'Niloy Debnath', orgSlug: 'acme-corp' },
    { email: 'ashraful178@gmail.com', name: 'Ashraful Alam', orgSlug: 'desh-it-bd' },
    { email: 'demo@proshikhon.com', name: 'Mobile Demo Learner', orgSlug: 'acme-corp' },
    { email: 'sultana.razia@example.com', name: 'Sultana Razia', orgSlug: 'carewell-health' },
  ];

  for (const learner of learnersToEnroll) {
    const lId = userMap[learner.email];
    if (!lId) continue;
    const lOrgId = orgMap[learner.orgSlug] || demoOrg.id;

    for (let i = 0; i < 3; i++) {
      const c = createdCourses[i];
      const isCompleted = i === 0;
      const progressPercent = isCompleted ? 100 : (i + 1) * 35;

      const enrollment = await prisma.enrollment.upsert({
        where: { uq_active_enrollment: { userId: lId, courseId: c.id, courseVersion: 1, cycle: 1 } },
        update: { progressPercent, status: isCompleted ? 'COMPLETED' : 'IN_PROGRESS' },
        create: {
          userId: lId,
          courseId: c.id,
          organizationId: lOrgId,
          progressPercent,
          status: isCompleted ? 'COMPLETED' : 'IN_PROGRESS',
          completedAt: isCompleted ? new Date() : null,
        },
      });

      if (isCompleted) {
        const certCode = `PROSHIKHON-2024-${c.slug.toUpperCase().slice(0, 4)}-${lId.slice(0, 4).toUpperCase()}`;
        await prisma.certificate.upsert({
          where: { certificateCode: certCode },
          update: {},
          create: {
            certificateCode: certCode,
            userId: lId,
            courseId: c.id,
            enrollmentId: enrollment.id,
            organizationId: lOrgId,
            recipientName: learner.name,
            courseTitle: c.title,
            issueDate: new Date(),
            completionDate: new Date(),
            verificationUrl: `http://localhost:3000/verify/${certCode}`,
            isValid: true,
          },
        });
      }
    }
  }

  console.log(`✅ Seeded ${createdCourses.length} real enterprise courses with modules, lessons, and quizzes!`);
  console.log('🎉 PROSHIKHON database seed successfully completed!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
