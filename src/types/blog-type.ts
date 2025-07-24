import { langMap } from "~/utils/language";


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
 