import type * as React from 'react';
import { TIME_SLOT_LABELS } from '@/utils/timeSlots';

interface CartItem {
  id: number;
  name: string;
  price: number;
  count: number;
}

interface EmailTemplateProps {
  name: string;
  phoneNumber: string;
  email: string;
  date: string;
  timeSlot: string;
  deliveryMode: 'pickup' | 'delivery';
  address: string;
  comment: string;
  total: number;
  cart: CartItem[];
  decisionUrl?: string;
}

export const EmailTemplate: React.FC<Readonly<EmailTemplateProps>> = ({
  name,
  phoneNumber,
  email,
  date,
  timeSlot,
  deliveryMode,
  address,
  comment,
  total,
  cart,
  decisionUrl,
}) => {
  const formattedDate = new Date(date).toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div>
      <h1>Nouvelle commande !</h1>
      <dl>
        <dt>Nom</dt>
        <dd>{name}</dd>
        <dt>Numéro de téléphone</dt>
        <dd>{phoneNumber}</dd>
        <dt>Email</dt>
        <dd>{email}</dd>
        <dt>Date de livraison</dt>
        <dd>
          {formattedDate} — {TIME_SLOT_LABELS[timeSlot] || timeSlot}
        </dd>
        <dt>Mode de réception</dt>
        <dd>{deliveryMode === 'pickup' ? 'En magasin' : 'Livraison'}</dd>
        {deliveryMode === 'delivery' && address && (
          <>
            <dt>Adresse de livraison</dt>
            <dd>{address}</dd>
          </>
        )}
        {comment && (
          <>
            <dt>Commentaire</dt>
            <dd>{comment}</dd>
          </>
        )}
      </dl>
      <h2>Liste des produits</h2>
      <table>
        <thead>
          <tr>
            <th>Produit</th>
            <th>Prix unitaire</th>
            <th>Quantité</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {cart.map((item) => (
            <tr key={item.id}>
              <td>{item.name}</td>
              <td>{item.price.toFixed(2)}€</td>
              <td>{item.count}</td>
              <td>{(item.count * item.price).toFixed(2)}€</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Total : {total.toFixed(2)}€</h2>
      {decisionUrl && (
        <>
          <p style={{ margin: '24px 0' }}>
            <a
              href={decisionUrl}
              style={{
                display: 'inline-block',
                padding: '14px 24px',
                background: '#d4af37',
                color: '#1a1613',
                fontSize: '18px',
                fontWeight: 'bold',
                textDecoration: 'none',
                borderRadius: '4px',
              }}>
              Gérer la commande
            </a>
          </p>
          <p>
            <small>Ce lien est valable 14 jours.</small>
          </p>
        </>
      )}
    </div>
  );
};

interface CustomerEmailTemplateProps {
  name: string;
  date: string;
  timeSlot: string;
  deliveryMode: 'pickup' | 'delivery';
  total: number;
  cart: CartItem[];
  siteUrl: string;
}

export const CustomerEmailTemplate: React.FC<
  Readonly<CustomerEmailTemplateProps>
> = ({ name, date, timeSlot, deliveryMode, total, cart, siteUrl }) => {
  const formattedDate = new Date(date).toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div>
      <h1>Demande de commande reçue</h1>
      <p>Bonjour {name},</p>
      <p>
        Nous avons bien reçu votre demande de commande et nous vous en
        remercions !
      </p>
      <p>
        Votre boulanger va l'étudier et vous recevrez un email pour confirmer le
        créneau de livraison, ou vous proposer une autre date.
      </p>
      <h2>Récapitulatif de votre commande</h2>
      <p>
        <strong>Date de livraison souhaitée :</strong> {formattedDate} —{' '}
        {TIME_SLOT_LABELS[timeSlot] || timeSlot}
      </p>
      <p>
        <strong>Mode de réception :</strong>{' '}
        {deliveryMode === 'pickup' ? 'En magasin' : 'Livraison'}
      </p>
      <table>
        <thead>
          <tr>
            <th>Produit</th>
            <th>Prix unitaire</th>
            <th>Quantité</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {cart.map((item) => (
            <tr key={item.id}>
              <td>{item.name}</td>
              <td>{item.price.toFixed(2)}€</td>
              <td>{item.count}</td>
              <td>{(item.count * item.price).toFixed(2)}€</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Total : {total.toFixed(2)}€</h2>
      <p>
        Ce total est donné à titre indicatif, en fonction de la personnalisation
        de vos produits notamment. Des frais de livraison pourront être ajoutés
        le cas échéant.
      </p>
      <p>
        À très bientôt,
        <br />
        <strong>L&rsquo;équipe des Miches à Micha</strong>
      </p>
      <p>
        <small>
          <a href={siteUrl}>{siteUrl}</a>
        </small>
      </p>
    </div>
  );
};

interface OrderDecisionEmailProps {
  name: string;
  date: string;
  timeSlot: string;
  decision: 'accept' | 'refuse' | 'other';
  note: string;
  siteUrl: string;
}

const DECISION_TITLES = {
  accept: 'Commande confirmée',
  refuse: 'Commande non disponible',
  other: 'Une proposition pour votre commande',
} as const;

export const OrderDecisionEmail: React.FC<
  Readonly<OrderDecisionEmailProps>
> = ({ name, date, timeSlot, decision, note, siteUrl }) => {
  const formattedDate = new Date(date).toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const slot = TIME_SLOT_LABELS[timeSlot] || timeSlot;

  const intro = {
    accept: `Bonne nouvelle, votre commande est confirmée pour le ${formattedDate} — ${slot}.`,
    refuse: `Nous sommes désolés, nous ne pouvons pas honorer votre commande du ${formattedDate} — ${slot}.`,
    other: `Concernant votre commande du ${formattedDate} — ${slot}, voici notre proposition.`,
  }[decision];

  return (
    <div>
      <h1>{DECISION_TITLES[decision]}</h1>
      <p>Bonjour {name},</p>
      <p>{intro}</p>
      {note && (
        <>
          <h2>Message de votre boulanger</h2>
          <p>{note}</p>
        </>
      )}
      {decision !== 'accept' && (
        <p>
          N'hésitez pas à nous répondre ou à nous appeler au 06 52 39 48 79 pour
          convenir d'une nouvelle date.
        </p>
      )}
      <p>
        À très bientôt,
        <br />
        <strong>L&rsquo;équipe des Miches à Micha</strong>
      </p>
      <p>
        <small>
          <a href={siteUrl}>{siteUrl}</a>
        </small>
      </p>
    </div>
  );
};
