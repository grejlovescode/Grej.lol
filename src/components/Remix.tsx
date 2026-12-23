'use client';

import Link from 'next/link';
import { keepLook, type Look } from '@/lib/site/look';

/** Takes the colors and the layout to a visitor's own first page. Nothing that belongs to the owner comes along. */
export const Remix = ({ look }: { look: Look }) => <Link href="/register" onClick={() => keepLook(look)} className="hover:text-bone">Make one like this</Link>;
