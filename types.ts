export interface Step {
  id: string;
  name: string;
  position: number;
  options?: Option[];
}

export interface Option {
  id: string;
  step_id: string;
  name: string;
  image_url: string;
  available: boolean;
  position: number;
}

export type RuleMode = 'all' | 'none' | 'choose';

export interface Rule {
  source_option_id: string;
  target_step_id: string;
  mode: RuleMode;
  allowed_option_ids: string[];
}

export interface Submission {
  id: string;
  submitted_at: string;
  customer_name: string;
  email: string;
  phone: string;
  quantity: number;
  notes: string | null;
  selections?: SubmissionSelection[];
}

export interface SubmissionSelection {
  submission_id: string;
  step_id: string;
  option_id: string;
  step?: Step;
  option?: Option;
}

export type Selections = Record<string, string>; // stepId → optionId
