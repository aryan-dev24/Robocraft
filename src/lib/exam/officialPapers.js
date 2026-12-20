/**
 * Official CISCE links shown in Exam Prep, by class.
 *
 * Verified 20 Dec 2026 (cisce.org geo-blocks some networks, so verification
 * was via the indexed page crawl, not a direct fetch):
 * - Class X: the official ICSE 2027 specimen landing page, which lists
 *   "Robotics and Artificial Intelligence - Download". The old direct PDF
 *   URL (ICSE_2025_SPECIMEN_661_RAI.pdf) 404'd in the live re-audit, so we
 *   link the landing page instead of guessing a PDF filename.
 * - Class XI: the ISC Robotics syllabus PDF (2027 edition, Classes XI-XII),
 *   verified live with full text extracted.
 * Class IX papers are set by schools, so Class IX points to the Class X
 * specimen page for format and does not claim a CISCE Class IX paper.
 * No internal TODO text is ever shown to students.
 */

export const CLASS_X_SPECIMEN_URL = 'https://cisce.org/specimen-question-papers-icse-class-x-2027/';
export const ISC_ROBOTICS_SYLLABUS_URL = 'https://cisce.org/wp-content/uploads/2025/04/37.-ISC-Robotics.pdf';

const CLASS_X_SPECIMEN_LINK = {
  kind: 'specimen',
  url: CLASS_X_SPECIMEN_URL,
  label: 'Class X specimen papers on cisce.org - choose Robotics and Artificial Intelligence',
};

export const OFFICIAL_PAPERS = {
  class_9: {
    title: 'Official CISCE specimen (Class X)',
    blurb: 'Class IX papers are set by your school. Opens outside RoboCraft.',
    note: 'Class IX papers are set by your school; see the official Class X specimen for format.',
    links: [CLASS_X_SPECIMEN_LINK],
  },
  class_10: {
    title: 'Official CISCE specimen paper',
    blurb: 'Specimen papers from the CISCE website. Opens outside RoboCraft.',
    note: 'A specimen paper is a sample paper that CISCE publishes for a subject. Practise the official one alongside RoboCraft papers.',
    links: [CLASS_X_SPECIMEN_LINK],
  },
  class_11: {
    title: 'Official ISC syllabus',
    blurb: 'Syllabus from the CISCE website. Opens outside RoboCraft.',
    note: 'The ISC Robotics syllabus lists the topics for Class XI. No Class XI specimen link is listed yet.',
    links: [{ kind: 'syllabus', url: ISC_ROBOTICS_SYLLABUS_URL, label: 'Official syllabus: ISC Robotics 2027 (PDF)' }],
  },
};
