export interface FeedbackCriterion {
    criterion: string;
    score: number;
    comments: string;
    suggestions: string | null;
  }
  
  export interface FeedbackResponse {
    submission_id: number;
    overall_score: number;
    overall_comments: string;
    criteria: FeedbackCriterion[];
  }
  
  export interface SubmissionWithFeedback {
    submission_id: number;
    course_id: number;
    title: string;
    text_content: string;
    overall_score: number | null;
    overall_comments: string | null;
    criteria: FeedbackCriterion[];
  }
  
  export async function submitForMarking(data: {
    course_id: number;
    title: string;
    text_content: string;
  }): Promise<FeedbackResponse> {
    const form = new FormData();
    form.append('course_id', String(data.course_id));
    form.append('title', data.title);
    form.append('text_content', data.text_content);
    const res = await api.post('/api/feedback/submit', form);
    return res.data;
  }
  
  export async function getFeedback(submissionId: number): Promise<FeedbackResponse> {
    const res = await api.get(`/api/feedback/${submissionId}`);
    return res.data;
  }
  
  export async function listAllSubmissions(): Promise<SubmissionWithFeedback[]> {
    const res = await api.get('/api/feedback/all');
    return res.data;
<<<<<<< HEAD
  }
=======
  }
>>>>>>> c32e685c668c1c5c960e21e923a8e6c43d6e3825
