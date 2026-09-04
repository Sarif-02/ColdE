import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import nodemailer from 'nodemailer'

export async function POST(request) {
  try {
    // Verify user is logged in
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return Response.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { action } = await request.json()

    // ==========================================
    // TEST CONNECTION
    // ==========================================
    if (action === 'test') {
      const { smtpHost, smtpPort, smtpUser, smtpPass, senderEmail } =
        await request.json()

      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: parseInt(smtpPort),
          secure: smtpPort === '465',
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        })

        await transporter.verify()

        return Response.json({
          success: true,
          message: 'Connection successful',
        })
      } catch (err) {
        return Response.json({
          success: false,
          message: 'Connection failed: ' + err.message,
        })
      }
    }

    return Response.json({ error: 'Invalid action' }, { status: 400 })

  } catch (error) {
    console.error('Sender connect error:', error)
    return Response.json(
      { error: 'Server error' },
      { status: 500 }
    )
  }
}