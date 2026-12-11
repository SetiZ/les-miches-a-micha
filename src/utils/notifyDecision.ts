import { render } from '@react-email/render';
import { createElement } from 'react';
import { OrderDecisionEmail } from '../components/react/EmailTemplate';
import { sendMail } from './mailer';
import type { Decision, OrderPayload } from './orderToken';
import { SITE_URL } from './site';

const SUBJECTS: Record<Decision, string> = {
  accept: 'Votre commande est confirmée — Les Miches à Micha',
  refuse: 'Votre commande — Les Miches à Micha',
  other: 'Une proposition pour votre commande — Les Miches à Micha',
};

export async function notifyDecision(
  order: OrderPayload,
  decision: Decision,
  note: string,
): Promise<void> {
  const html = await render(
    createElement(OrderDecisionEmail, {
      name: order.name,
      date: order.date,
      timeSlot: order.slot,
      decision,
      note,
      siteUrl: SITE_URL,
    }),
  );

  await sendMail({ to: order.email, subject: SUBJECTS[decision], html });
}
