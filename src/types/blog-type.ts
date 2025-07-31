import { langMap } from "~/utils/constants";


export type SupportedLanguage = keyof typeof langMap;

export type CreateBlogData = {
    productTitle: string;
    productDescription?: string;
    language: SupportedLanguage;
 };
 
export type ListBlogQuery = { 
   limit: number; 
   offset: number; 
 };
 