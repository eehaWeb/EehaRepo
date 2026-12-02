import type { Route } from './+types/checkout.success';
import { seo } from '@/lib/seo';
import { HERO_IMAGE } from '@/constants/store';
import { CheckoutResult } from '@/components/cart/checkout-result';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Thank You — Eeha',description:'Thank you for your order.',image:HERO_IMAGE,noindex:true});}
export default function Success(){return <CheckoutResult success/>;}
