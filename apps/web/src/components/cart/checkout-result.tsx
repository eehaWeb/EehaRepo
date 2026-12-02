import { useEffect } from 'react';
import { Link } from 'react-router';
import { useCart } from '@/hooks/use-ecommerce-cart';
export function CheckoutResult({success}:{success:boolean}){const {isLoading,clear}=useCart();useEffect(()=>{if(success&&!isLoading)clear();},[success,isLoading,clear]);return <main className="section-rail empty-state"><p className="eyebrow">EEHA</p><h1>{success?'Good things are on their way.':'Your bag is waiting.'}</h1><p>{success?'Thank you for shopping with us. Your order is confirmed and your receipt will arrive by email.':'Checkout was cancelled. Nothing was charged, and your shopping bag is unchanged.'}</p><Link className="button" to={success?'/shop':'/cart'}>{success?'Keep exploring':'Back to your bag'} ↗</Link></main>;}
