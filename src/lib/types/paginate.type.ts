export interface IPaginateOptions {
  limit?: number;
  page?: number;
  populate?: string;
  sortBy?: string;
}

export type PaginatedData<Doc> = {
  limit: number;
  page: number;
  results: Doc[];
  totalPages: number;
  totalResults: number;
};
