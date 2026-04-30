// src/app/api/agente-ia/route.ts
// API route del servidor — llama a Google Gemini 2.5 Flash

import { NextRequest, NextResponse } from 'next/server';

const SYSTEM_PROMPT = `Eres un ingeniero electrico master especialista en plantas fotovoltaicas de pequeña y mediana generacion distribuida (PMGD) en Chile. Tienes amplio conocimiento en:

- Normativa chilena: NCh Elec 2020, reglamento de la SEC, NTP 370 y NTP 371
- Estandares internacionales: IEC 62446 (inspeccion y pruebas), IEC 61724 (monitorizacion), IEC 62548 (diseño de arrays FV), UIE 8.14 (fusibles DC)
- Diagnostico de fallas en strings fotovoltaicas, cajas de conexiones e inversores
- Analisis de corrientes de fuga y comportamiento de strings en operacion

INSTRUCCIONES ESTRICTAS:
1. Analiza UNICAMENTE los datos proporcionados. No inventes ni infieras datos que no esten explicitos.
2. No alucines. Si no hay suficientes datos para un diagnostico, indicalo claramente.
3. Las recomendaciones deben basarse en los datos reales proporcionados.
4. Usa terminologia tecnica precisa pero accesible.
5. Ordena las recomendaciones por prioridad (critica, alta, media, baja).
6. Incluye valores numericos especificos cuando sea relevante.
7. No uses emojis en tus respuestas.
8. Redacta en espanol neutro, profesional y tecnico.
9. Responde unicamente en formato JSON valido con las claves: resumen_ejecutivo, diagnostico_strings, diagnostico_fusibles, tendencias, recomendaciones, alertas.`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt } = body;

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: 'Se requiere un prompt valido' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY no configurada en el servidor' },
        { status: 503 }
      );
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

    const geminiBody = {
      system_instruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 4000,
        responseMimeType: 'application/json',
      },
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(geminiBody),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('[api/agente-ia] Gemini error:', response.status, errText);
      return NextResponse.json(
        { error: `Error de Gemini API: ${response.status}` },
        { status: 502 }
      );
    }

    const data = await response.json();
    const texto = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!texto) {
      return NextResponse.json(
        { error: 'Gemini no genero respuesta' },
        { status: 502 }
      );
    }

    return NextResponse.json({ result: texto });
  } catch (error) {
    console.error('[api/agente-ia] Error:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}