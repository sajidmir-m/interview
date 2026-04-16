export type UserRole = "admin" | "candidate" | "interviewer";

export type Job = {
  id: string;
  title: string;
  description: string;
  required_skills: string;
  screening_criteria: string;
  created_by: string;
  created_at: string;
};

export type Profile = {
  id: string;
  full_name: string;
  role: UserRole;
  resume_url: string | null;
  skills: string | null;
};

export type Application = {
  id: string;
  user_id: string;
  job_id: string;
  screening_score: number;
  interview_score: number;
  final_score: number;
  rank: number | null;
  created_at: string;
  profiles?: Pick<Profile, "full_name">;
  jobs?: Pick<Job, "title">;
};

export type Interview = {
  id: string;
  candidate_id: string;
  interviewer_id: string | null;
  job_id: string;
  room_url: string;
  video_url: string | null;
  feedback: string | null;
  communication_score: number | null;
  technical_score: number | null;
  problem_solving_score: number | null;
  overall_rating: number | null;
  created_at: string;
};

export type InterviewSlot = {
  id: string;
  job_id: string;
  interviewer_id: string;
  scheduled_at: string;
  status: "open" | "booked";
  booked_candidate_id: string | null;
  meeting_url: string | null;
  created_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  title: string;
  body: string;
  read: boolean;
  created_at: string;
};

