import { Dashboard } from "@/components/learner/screens/Dashboard";
import { learningMinutes, myCourses, notificationStates, totalLessonsCompleted } from "@/lib/server/learnerRepository";
import { loadLearner } from "@/lib/server/learnerPage";
import { certificatesFor } from "@/lib/server/certificates";

export const dynamic = "force-dynamic";

export default async function LearnerDashboardPage() {
  const { learner, snap } = await loadLearner("/learn");
  return (
    <Dashboard
      snap={snap}
      courses={myCourses(snap)}
      certificates={certificatesFor(learner.email)}
      name={learner.name}
      notifications={notificationStates(learner.email).slice(0, 4)}
      learningMinutes={learningMinutes(snap)}
      lessonsCompleted={totalLessonsCompleted(snap)}
    />
  );
}
