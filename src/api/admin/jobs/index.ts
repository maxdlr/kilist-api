import { deleteOrphansJob } from "./orphanJobs";
import { AdminJob } from "./types";

export const ADMIN_JOBS: AdminJob[] = [deleteOrphansJob];

export const findAdminJob = (id: string) =>
  ADMIN_JOBS.find((job) => job.id === id);
