export interface StudentProfile {
  id: string;
  surname: string;
  name: string;
  patronymic?: string;
  email?: string;
  code: string;
}

export interface SchoolClass {
  id: string;
  title: string;
  grade: number;
  students: StudentProfile[];
  createdAt: string;
}
