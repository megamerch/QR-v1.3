import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

function detectDevice(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  if (ua.includes('tablet') || ua.includes('ipad')) {
    return 'tablet';
  } else if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
    return 'mobile';
  } else {
    return 'desktop';
  }
}

function detectBrowser(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  if (ua.includes('firefox')) return 'Firefox';
  if (ua.includes('edg')) return 'Edge';
  if (ua.includes('chrome')) return 'Chrome';
  if (ua.includes('safari')) return 'Safari';
  if (ua.includes('opera')) return 'Opera';
  return 'Unknown';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const url = new URL(req.url);
    const shortCode = url.pathname.split('/').pop();

    if (!shortCode) {
      return new Response('Missing short code', {
        status: 400,
        headers: corsHeaders,
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: qrCode, error: qrError } = await supabase
      .from('qr_codes')
      .select('*')
      .eq('short_code', shortCode)
      .maybeSingle();

    if (qrError || !qrCode) {
      return new Response('QR code not found', {
        status: 404,
        headers: corsHeaders,
      });
    }

    if (!qrCode.is_active) {
      return new Response('QR code is inactive', {
        status: 410,
        headers: corsHeaders,
      });
    }

    if (qrCode.expires_at && new Date(qrCode.expires_at) < new Date()) {
      return new Response('QR code has expired', {
        status: 410,
        headers: corsHeaders,
      });
    }

    const userAgent = req.headers.get('user-agent') || '';
    const referer = req.headers.get('referer') || '';
    const deviceType = detectDevice(userAgent);
    const browser = detectBrowser(userAgent);

    await supabase.from('qr_clicks').insert({
      qr_code_id: qrCode.id,
      user_agent: userAgent,
      referer: referer,
      device_type: deviceType,
      browser: browser,
    });

    let redirectUrl = '';
    const content = qrCode.content;

    switch (qrCode.qr_type) {
      case 'url':
        redirectUrl = content.url || '';
        break;
      case 'email':
        redirectUrl = `mailto:${content.email}${content.subject ? `?subject=${encodeURIComponent(content.subject)}` : ''}${content.body ? `${content.subject ? '&' : '?'}body=${encodeURIComponent(content.body)}` : ''}`;
        break;
      case 'phone':
        redirectUrl = `tel:${content.phone}`;
        break;
      case 'sms':
        redirectUrl = `sms:${content.phone}${content.message ? `?body=${encodeURIComponent(content.message)}` : ''}`;
        break;
      default:
        return new Response('Unsupported QR type for redirect', {
          status: 400,
          headers: corsHeaders,
        });
    }

    return new Response(null, {
      status: 302,
      headers: {
        ...corsHeaders,
        'Location': redirectUrl,
      },
    });
  } catch (error) {
    console.error('Error processing redirect:', error);
    return new Response('Internal server error', {
      status: 500,
      headers: corsHeaders,
    });
  }
});