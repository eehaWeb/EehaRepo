import type { Route } from './+types/checkout.cancelled';
import { seo } from '@/lib/seo';
import { HERO_IMAGE } from '@/constants/store';
import { CheckoutResult } from '@/components/cart/checkout-result';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Checkout Cancelled — Eeha',description:'Nothing was charged. Your shopping bag is unchanged.',image:HERO_IMAGE,noindex:true});}
export default function Cancelled(){return <CheckoutResult success={false}/>;}
