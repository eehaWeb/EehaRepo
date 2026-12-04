import type { Route } from './+types/shop';
import { seo } from '@/lib/seo';
import { getProducts, getCategories, EcommerceApiError } from '@/api/ecommerce-api';
import { HERO_IMAGE } from '@/constants/store';
import { Catalogue } from '@/components/shop/catalogue';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Shop the Full Edit — Eeha',description:'Browse skincare, hair care and clothing. Search the collection and find your everyday favourites.',image:HERO_IMAGE,jsonLd:{'@context':'https://schema.org','@type':'CollectionPage',name:'The Eeha collection'}})}
export async function loader(){try {const [products,categories]=await Promise.all([getProducts({limit:2000,exclude_types:'subscription',sort_by:'order',order:'ASC'}),getCategories()]);return {products:products.products,categories:categories.categories,error:false};}catch(e){if(e instanceof EcommerceApiError&&e.status===404)throw new Response('Not found',{status:404});return {products:[],categories:[],error:true};}}
export default function Shop({loaderData}:Route.ComponentProps){return <Catalogue {...loaderData}/>}
