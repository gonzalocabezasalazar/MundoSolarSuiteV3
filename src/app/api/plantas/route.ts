import { NextResponse } from 'next/server';
import { plantas, tecnicos } from '@/lib/mock-data';

export async function GET() {
  // Cuando conecten Firebase, aqui se consulta Firestore
  // Por ahora entrega mockdata directamente
  return NextResponse.json({
    plantas,
    tecnicos,
  });
}