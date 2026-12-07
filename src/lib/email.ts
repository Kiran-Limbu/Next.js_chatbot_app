import nodemailer from "nodemailer";

type OtpEmail = {
	to: string;
	subject: string;
	otp: string;
	purpose: string;
};

let transporter: ReturnType<typeof nodemailer.createTransport> | undefined;

function getTransporter() {
	if (transporter) {
		return transporter;
	}

	const host = process.env.SMTP_HOST;
	const port = Number(process.env.SMTP_PORT ?? "587");
	const user = process.env.SMTP_USER;
	const password = process.env.SMTP_PASSWORD;
	const secureSetting = process.env.SMTP_SECURE?.toLowerCase();

	if (!host || !user || !password || !process.env.EMAIL_FROM) {
		throw new Error(
			"SMTP_HOST, SMTP_USER, SMTP_PASSWORD, and EMAIL_FROM must be configured.",
		);
	}

	if (!Number.isInteger(port) || port < 1 || port > 65535) {
		throw new Error("SMTP_PORT must be a valid port number.");
	}

	if (secureSetting && secureSetting !== "true" && secureSetting !== "false") {
		throw new Error('SMTP_SECURE must be either "true" or "false".');
	}

	const secure = secureSetting ? secureSetting === "true" : port === 465;

	transporter = nodemailer.createTransport({
		host,
		port,
		secure,
		requireTLS: !secure,
		auth: { user, pass: password },
	});

	return transporter;
}

function escapeHtml(value: string) {
	return value.replace(/[&<>"']/g, (character) => {
		const entities: Record<string, string> = {
			"&": "&amp;",
			"<": "&lt;",
			">": "&gt;",
			'"': "&quot;",
			"'": "&#39;",
		};
		return entities[character];
	});
}

export async function sendOtpEmail({ to, subject, otp, purpose }: OtpEmail) {
	const from = process.env.EMAIL_FROM;
	if (!from) {
		throw new Error("EMAIL_FROM must be configured.");
	}

	const safeOtp = escapeHtml(otp);
	const safePurpose = escapeHtml(purpose);
	const text = `Your Lumina security code to ${purpose} is ${otp}. It expires in 5 minutes. Never share this code with anyone. If you did not request it, you can ignore this email.`;
	const html = `<!doctype html>
<html lang="en">
	<body style="margin:0;padding:32px 16px;background-color:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#211a12;">
		<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
			<tr>
				<td style="padding:24px 32px;background:#211a12;color:#ffffff;font-size:20px;font-weight:700;">Lumina</td>
			</tr>
			<tr>
				<td style="padding:32px;">
					<p style="margin:0 0 12px;color:#6b7280;font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Security verification</p>
					<h1 style="margin:0 0 16px;font-size:24px;line-height:1.3;">Your one-time code</h1>
					<p style="margin:0 0 24px;color:#4b5563;font-size:16px;line-height:1.6;">Use this code to ${safePurpose}:</p>
					<div style="padding:18px 16px;border:1px solid #f4b860;border-radius:8px;background:#fffaf0;text-align:center;color:#211a12;font-size:32px;font-weight:700;letter-spacing:8px;">${safeOtp}</div>
					<p style="margin:24px 0 8px;color:#4b5563;font-size:14px;line-height:1.6;">This code expires in <strong>5 minutes</strong>.</p>
					<p style="margin:0;color:#4b5563;font-size:14px;line-height:1.6;"><strong>Never share this code.</strong> Lumina will never ask you to send it to us.</p>
					<p style="margin:24px 0 0;color:#6b7280;font-size:13px;line-height:1.6;">If you did not request this code, you can safely ignore this email.</p>
				</td>
			</tr>
		</table>
	</body>
</html>`;

	await getTransporter().sendMail({ from, to, subject, text, html });
}
