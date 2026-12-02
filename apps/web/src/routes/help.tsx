import type { Route } from './+types/help';
import { seo } from '@/lib/seo';
import { HERO_IMAGE } from '@/constants/store';
import { ShoppingHelp } from '@/components/help/shopping-help';
import { shoppingFaqs } from '@/data/shopping-faqs';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Shopping Help, Delivery & Returns — Eeha',description:'Find answers about shopping, delivery, payments, returns and your account. Contact the Eeha team.',image:HERO_IMAGE,jsonLd:{'@context':'https://schema.org','@type':'FAQPage',mainEntity:shoppingFaqs.map(x=>({'@type':'Question',name:x.question,acceptedAnswer:{'@type':'Answer',text:x.answer}}))}});}
export default function Help(){return <ShoppingHelp/>;}
