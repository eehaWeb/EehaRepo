import type { Route } from './+types/account';
import { seo } from '@/lib/seo';
import { HERO_IMAGE } from '@/constants/store';
import { ShopperAccount } from '@/components/account/shopper-account';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Your Account & Favourites — Eeha',description:'Sign in, create your customer account and manage your saved favourites.',image:HERO_IMAGE,noindex:true});}
export default function Account(){return <ShopperAccount/>;}
