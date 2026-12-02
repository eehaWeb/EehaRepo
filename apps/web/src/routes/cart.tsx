import type { Route } from './+types/cart';
import { seo } from '@/lib/seo';
import { HERO_IMAGE } from '@/constants/store';
import { ShoppingBag } from '@/components/cart/shopping-bag';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Your Shopping Bag — Eeha',description:'Review your everyday essentials and continue to secure checkout.',image:HERO_IMAGE,noindex:true});}
export default function Cart(){return <ShoppingBag/>;}
