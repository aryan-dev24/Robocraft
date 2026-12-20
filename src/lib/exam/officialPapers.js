/**
 * Official CISCE links shown in Exam Prep, by class.
 *
 * Only links the owner supplied or that were fetched during the audit are listed. Each class keeps a
 * visible TODO(owner) until its link is confirmed on cisce.org. Class IX papers are set by schools,
 * so Class IX points to the Class X specimen for format and does not claim a CISCE Class IX paper.
 */

export const CLASS_X_SPECIMEN_URL = 'https://cisce.org/wp-content/uploads/2024/06/ICSE_2025_SPECIMEN_661_RAI.pdf';
export const ISC_ROBOTICS_SYLLABUS_URL = 'https://cisce.org/wp-content/uploads/2025/04/37.-ISC-Robotics.pdf';

const CLASS_X_SPECIMEN_LINK = {
  kind: 'specimen',
  url: CLASS_X_SPECIMEN_URL,
  label: 'Class X specimen: ICSE 2025 Robotics and Artificial Intelligence (PDF)',
};

const CLASS_X_TODO = 'TODO(owner): confirm on cisce.org that this PDF is the Class X paper. The PDF itself does not print its class.';

export const OFFICIAL_PAPERS = {
  class_9: {
    title: 'Official CISCE specimen (Class X)',
    blurb: 'Class IX papers are set by your school. Opens outside RoboCraft.',
    note: 'Class IX papers are set by your school; see the official Class X specimen for format.',
    links: [CLASS_X_SPECIMEN_LINK],
    todo: CLASS_X_TODO,
  },
  class_10: {
    title: 'Official CISCE specimen paper',
    blurb: 'Sample paper from the CISCE website. Opens outside RoboCraft.',
    note: 'A specimen paper is a sample paper that CISCE publishes for a subject. Practise the official one alongside RoboCraft papers.',
    links: [CLASS_X_SPECIMEN_LINK],
    todo: CLASS_X_TODO,
  },
  class_11: {
    title: 'Official ISC syllabus',
    blurb: 'Syllabus from the CISCE website. Opens outside RoboCraft.',
    note: 'The ISC Robotics syllabus lists the topics for Class XI. No Class XI specimen link is listed yet.',
    links: [{ kind: 'syllabus', url: ISC_ROBOTICS_SYLLABUS_URL, label: 'Official syllabus: ISC Robotics (PDF)' }],
    todo: 'TODO(owner): this link was supplied by the owner and could not be opened from the build sandbox. Confirm it opens and is the ISC Robotics syllabus. Add a Class XI specimen only after its URL is verified.',
  },
};
