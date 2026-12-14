import { randomUUID } from 'node:crypto';
import { render } from '@react-email/render';
import type { APIRoute } from 'astro';
import { createElement } from 'react';
import {
  CustomerEmailTemplate,
  EmailTemplate,
} from '../../components/react/EmailTemplate';
import carte from '../../data/carte.json';
import { BAKERY_EMAIL, mailConfigured, sendMail } from '../../utils/mailer';
import {
  earliestOrderDate,
  isValidDate,
  orderLoad,
} from '../../utils/orderRules';
import { signOrder } from '../../utils/orderToken';
import { SITE_URL } from '../../utils/site';
import { TIME_SLOTS } from '../../utils/timeSlots';

const ORDER_SECRET = process.env.ORDER_SECRET ?? import.meta.env.ORDER_SECRET;

export const POST: APIRoute = async ({ request }) => {
  if (!mailConfigured || !ORDER_SECRET) {
    console.error('Email service or ORDER_SECRET is not set');
    return new Response(
      JSON.stringify({ error: 'Email service misconfigured' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }

  try {
    const parsed = await request.json();

    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    // Rebuild the cart from carte.json so names, prices and the total shown in
    // the emails can never be forged by the client.
    const rawCart: { id?: unknown; count?: unknown }[] =
      Array.isArray(parsed.cart) && parsed.cart.length <= 200
        ? parsed.cart
        : [];
    const trustedCart = rawCart.flatMap((item) => {
      const product = item
        ? carte.products.find((p) => p.id === item.id)
        : undefined;
      const count =
        typeof item?.count === 'number' ? Math.floor(item.count) : 0;
      if (!product || count < 1) return [];
      return [
        {
          id: product.id,
          name: product.title,
          price: product.prix,
          poids: typeof product.poids === 'number' ? product.poids : null,
          // shortcut: count clamped to 99, raise if a real order ever needs more
          count: Math.min(count, 99),
        },
      ];
    });

    const slot =
      typeof parsed.timeSlot === 'string' &&
      TIME_SLOTS.some((option) => option.value === parsed.timeSlot)
        ? String(parsed.timeSlot)
        : null;

    if (
      !parsed.name ||
      typeof parsed.name !== 'string' ||
      typeof parsed.date !== 'string' ||
      !isValidDate(parsed.date) ||
      typeof parsed.email !== 'string' ||
      !EMAIL_RE.test(parsed.email) ||
      !slot ||
      trustedCart.length === 0 ||
      (parsed.deliveryMode === 'delivery' && !parsed.address)
    ) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }
    const deliveryMode =
      parsed.deliveryMode === 'delivery' ? 'delivery' : 'pickup';

    const load = orderLoad(trustedCart);
    const earliest = earliestOrderDate(load);
    if (parsed.date < earliest) {
      const readable = new Date(`${earliest}T00:00:00`).toLocaleDateString(
        'fr-FR',
        { weekday: 'long', day: 'numeric', month: 'long' },
      );
      return new Response(
        JSON.stringify({
          error: `Cette date est trop proche pour la taille de votre commande. Première date possible : ${readable}.`,
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }

    const total = trustedCart.reduce(
      (sum, item) => sum + item.price * item.count,
      0,
    );

    const orderDate = new Date().toLocaleString('fr-FR', {
      timeZone: 'Europe/Paris',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const orderId = randomUUID();
    const token = signOrder(
      {
        id: orderId,
        name: parsed.name,
        email: parsed.email,
        date: parsed.date,
        slot,
        mode: deliveryMode,
        total,
        items: trustedCart.map(({ id, name, price, count }) => ({
          id,
          name,
          price,
          count,
        })),
      },
      ORDER_SECRET,
    );

    const emailHtml = await render(
      createElement(EmailTemplate, {
        name: parsed.name,
        phoneNumber: parsed.phoneNumber,
        email: parsed.email,
        date: parsed.date,
        timeSlot: slot,
        deliveryMode,
        address: parsed.address,
        comment: parsed.comment,
        total,
        cart: trustedCart,
        decisionUrl: `${SITE_URL}/commande/${token}`,
      }),
    );

    const customerEmailHtml = await render(
      createElement(CustomerEmailTemplate, {
        name: parsed.name,
        date: parsed.date,
        timeSlot: slot,
        deliveryMode,
        total,
        cart: trustedCart,
        siteUrl: SITE_URL,
      }),
    );

    await sendMail({
      to: [BAKERY_EMAIL],
      subject: `Commande du ${orderDate}`,
      html: emailHtml,
    });

    await sendMail({
      to: [parsed.email],
      subject: 'Demande de commande — Les Miches à Micha',
      html: customerEmailHtml,
    });

    console.log('Order emails sent successfully');
    return new Response(JSON.stringify({ id: orderId }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Failed to send order email:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to send order email' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }
};
