import type { Route } from './+types/home';
import { seo } from '@/lib/seo';
import { getProducts, getCategories, EcommerceApiError } from '@/api/ecommerce-api';
import { HERO_IMAGE } from '@/constants/store';
import { Hero } from '@/components/home/hero';
import { Essentials } from '@/components/home/essentials';
import { CategoryEdit } from '@/components/home/category-edit';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Eeha — Skincare, Hair Care & Everyday Style',description:'Discover your everyday essentials in skincare, hair care and clothing. A little glow. A lot of you.',image:HERO_IMAGE,jsonLd:[{'@context':'https://schema.org','@type':'WebSite',name:'Eeha'},{'@context':'https://schema.org','@type':'Organization',name:'Eeha'}]});}
export async function loader(){try{return {products:(await getProducts({limit:8,exclude_types:'subscription',sort_by:'order',order:'ASC'})).products,categories:(await getCategories()).categories,error:false};}catch(e){if(e instanceof EcommerceApiError&&e.status===404)throw new Response('Not found',{status:404});return {products:[],categories:[],error:true};}}
export default function HomePage({loaderData}:Route.ComponentProps){return <main><Hero/><Essentials {...loaderData}/><CategoryEdit categories={loaderData.categories}/></main>;}
