export interface PublicTeacher {
  id: number;
  slug: string;
  firstName: string;
  middleName: string;
  lastName: string;
  fullName: string;
  gender: string;
  qualification: string;
  specialization: string;
  joiningDate: string;
  experienceYears: number | null;
  profileImage: string;
  bio: string;
}

export interface PublicTeachersResponse {
  teachers: PublicTeacher[];
  subjects: string[];
}

export interface PublicTeacherDetailResponse {
  teacher: PublicTeacher;
  otherTeachers: PublicTeacher[];
}
