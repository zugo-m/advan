export type Profile = {
  id?: number;
  age: number;
  education: string;
  interests: string[];
  strengths: string[];
  experience?: string[];
  goals: string;
  label?: string;
  resumeText?: string;
  pace?: 3 | 5 | 7;
  biasCareer?: string;
  biasSkills?: string[];
  biasSkill?: string; // one-off focus for regenerate
  // Optional self-reported skills with levels for better gap analysis
  skills?: { name: string; level: 'beginner' | 'intermediate' | 'advanced' }[];
  // Optional desired plan length (weeks)
  durationWeeks?: number;
};

export type CareerSkillBuckets = {
  coreKnown: string[];
  coreUnknown: string[];
  adjacentKnown: string[];
  adjacentUnknown: string[];
};

export type CareerRecommendation = {
  name: string;
  rationale: string;
  skills: CareerSkillBuckets;
};

export type LearningWeek = {
  week: number;
  milestones: string[];
  tasks: string[];
};

export type InterviewPrep = {
  questions: string[];
  starTemplates: string[];
};

export type RecommendationResponse = {
  profileSummary: string;
  careers: CareerRecommendation[];
  learningPlan: LearningWeek[];
  interviewPrep?: InterviewPrep;
  raw?: string;
};

export type ProgressItem = {
  week: number;
  kind: 'milestone' | 'task';
  item_index: number;
  text: string;
  done: boolean;
};
