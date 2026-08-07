/**
 * Resend transactional email adapter.
 *
 * Kept intentionally thin — one shared client instance, one helper that
 * sends an email and normalises the (data, error) response shape so the
 * caller can distinguish "sent" vs "provider rejected" vs "network error"
 * without needing to catch exceptions.
 */
import { Resend } from 'resend'

let _resend
function getResend() {
  if (!_resend) {
    const key = process.env.RESEND_API_KEY
    if (!key) throw new Error('RESEND_API_KEY is not configured.')
    _resend = new Resend(key)
  }
  return _resend
}

const DEFAULT_FROM = process.env.RESEND_FROM_EMAIL || 'Procur <onboarding@resend.dev>'

/**
 * @param {{
 *   to: string | string[],
 *   subject: string,
 *   html: string,
 *   text?: string,
 *   from?: string,
 *   replyTo?: string,
 *   attachments?: Array<{ filename: string, content: string | Buffer, contentType?: string }>,
 * }} opts
 * @returns {Promise<{ ok: boolean, id?: string, error?: string }>}
 */
export async function sendEmail({ to, subject, html, text, from, replyTo, attachments }) {
  try {
    const client = getResend()
    const { data, error } = await client.emails.send({
      from: from || DEFAULT_FROM,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      text: text || html.replace(/<[^>]+>/g, '').trim(),
      ...(replyTo ? { replyTo } : {}),
      ...(Array.isArray(attachments) && attachments.length > 0
        ? { attachments: attachments.map((a) => ({
            filename:    a.filename,
            // Resend accepts base64 string or Buffer via `content`.
            content:     Buffer.isBuffer(a.content) ? a.content : Buffer.from(a.content, 'utf8'),
            contentType: a.contentType,
          })) }
        : {}),
    })
    if (error) {
      const msg = error?.message || error?.name || 'Email send failed'
      return { ok: false, error: msg }
    }
    return { ok: true, id: data?.id }
  } catch (err) {
    return { ok: false, error: err?.message || 'Email send threw' }
  }
}
