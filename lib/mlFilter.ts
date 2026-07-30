import type { Project } from "./types";

// Heuristic, not a real classification system — matches techTags against
// known ML/data-science keywords. Good enough for a handful of projects;
// would need a real `category` column if the project count grows a lot.
const ML_KEYWORDS = [
  "pytorch",
  "tensorflow",
  "cnn",
  "transformer",
  "scikit-learn",
  "keras",
  "machine learning",
  "ml",
  "lstm",
  "neural network",
  "deep learning",
];

export function isMLProject(project: Project): boolean {
  return project.techTags.some((tag) =>
    ML_KEYWORDS.includes(tag.toLowerCase())
  );
}

export function filterMLProjects(projects: Project[]): Project[] {
  return projects.filter(isMLProject);
}
