/* =====================================================================
   CONFIGURACIÓN DE LAVALIA — es el único archivo que tienes que editar.
   Aquí NO van secretos: la clave "anon" de Supabase es pública por diseño
   (la seguridad la dan las reglas de la base de datos). NUNCA pongas aquí
   la clave "service_role".
   ===================================================================== */
window.LAVALIA = {
  // Supabase → Project Settings → API
  SUPABASE_URL: 'https://vidovnhvxxfuuhzmjgev.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZpZG92bmh2eHhmdXVoem1qZ2V2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMjkwODQsImV4cCI6MjExMTgwNTA4NH0.jMYap5FauvBg8jqF6bvOV7bsXZrXZnQbyz6sQx0WZvY',

  // Número de WhatsApp de la lavandería con lada de país, solo dígitos.
  // Ejemplo: '529991234567'. Déjalo vacío para ocultar el botón.
  WHATSAPP: '',

  // Datos para transferencias. Se muestran al cliente que elige "Transferencia".
  // Ejemplo: 'Banco X · CLABE 0123 4567 8901 2345 67 · A nombre de Lavalia'
  BANK: '',

  // Cámbialo a true solo cuando hayas activado Mercado Pago (ver README, paso 8).
  CARD_PAYMENTS: false
};
