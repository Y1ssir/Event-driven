import { useState, useEffect, useRef } from 'react' // ✅ NOTIF — ajout de useRef
import './index.css'

const MENU_ITEMS = [
  { id: 1, name: 'Burger Maison', price: 12.5, icon: '🍔' },
  { id: 2, name: 'Pizza Margherita', price: 14.0, icon: '🍕' },
  { id: 3, name: 'Sushi Mix', price: 22.0, icon: '🍣' },
  { id: 4, name: 'Plat du Jour', price: 18.0, icon: '🥘', desc: '(Stock limité !)' },
  { id: 5, name: 'Tiramisu', price: 6.0, icon: '🍰' },
  { id: 6, name: 'Soda Frais', price: 3.5, icon: '🥤' }
];

// ✅ NOTIF — Map topic → { titre, message(payload) }
const NOTIF_CONFIG = {
  'order.placed': (p) => ({ title: '📝 Commande reçue', body: `Commande #${p?.orderId?.split('_')[1]} bien enregistrée.` }),
  'inventory.reserved': (p) => ({ title: '💳 Validation requise', body: `Le stock est prêt ! Veuillez valider le paiement pour la commande #${p?.orderId?.split('_')[1]}.` }),
  'payment.failed': (p) => ({ title: '❌ Paiement refusé', body: `Votre paiement a été refusé. Raison : ${p?.reason ?? 'inconnue'}.` }),
  'order.shipped': (p) => ({ title: '🛵 Commande en route !', body: `Commande #${p?.orderId?.split('_')[1]} expédiée via ${p?.carrier}. Tracking : ${p?.trackingCode}` }),
  'delivery.completed': (p) => ({ title: '🎉 Commande livrée !', body: `Votre commande #${p?.orderId?.split('_')[1]} a bien été livrée.` }),
  'order.out_of_stock': (p) => ({ title: '⚠️ Rupture de stock', body: `Désolé, un article de la commande #${p?.orderId?.split('_')[1]} est épuisé.` }),
  'order.cancelled': (p) => ({ title: '🚫 Commande annulée', body: `Commande #${p?.orderId?.split('_')[1]} annulée. Raison : ${p?.reason}` }),
};

function App() {
  const [cart, setCart] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');

  // ✅ NOTIF — Mémorise les événements déjà notifiés (clé unique = topic + orderId + timestamp)
  const isInitialLoad = useRef(true);
  const seenEvents = useRef(new Set());

  // ✅ NOTIF — Demande la permission au premier chargement
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        console.log('[Notif] Permission :', permission);
      });
    }
  }, []);

  // ✅ NOTIF — Envoie une notification navigateur
  const sendBrowserNotif = (title, body) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/vite.svg', // remplace par ton icône si tu en as une dans /public
      });
    }
  };

  const fetchEvents = async () => {
    try {
      const res = await fetch('http://localhost:8080/api/events');
      if (res.ok) {
        const data = await res.json();
        setEvents(data);

        data.forEach(event => {
          const key = `${event.topic}_${event.orderId}_${event.timestamp ?? event.topic}`;

          if (isInitialLoad.current) {
            // Premier chargement → on mémorise sans notifier
            seenEvents.current.add(key);
          } else {
            // Polls suivants → on notifie seulement les nouveaux
            if (!seenEvents.current.has(key)) {
              seenEvents.current.add(key);
              const config = NOTIF_CONFIG[event.topic];
              if (config) {
                const { title, body } = config(event);
                sendBrowserNotif(title, body);
              }
            }
          }
        });

        // Après le premier fetch, on passe en mode "notification active"
        isInitialLoad.current = false;
      }
    } catch (e) { }
  };

  useEffect(() => {
    fetchEvents();
    const interval = setInterval(fetchEvents, 1000);
    return () => clearInterval(interval);
  }, []);

  const registerUser = async (e) => {
    e.preventDefault();
    if (!regName || !regEmail) return;
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:8080/api/register?name=${encodeURIComponent(regName)}&email=${encodeURIComponent(regEmail)}`, { method: 'POST' });
      const data = await res.json();
      if (data.status === 'ok') {
        setUser({ userId: data.userId, name: regName, email: regEmail });
      }
    } catch (e) {
      alert("Erreur lors de l'inscription.");
    }
    setLoading(false);
  };

  const addToCart = (item) => setCart([...cart, item]);

  const removeFromCart = (index) => {
    const newCart = [...cart];
    newCart.splice(index, 1);
    setCart(newCart);
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price, 0);

  const checkout = async () => {
    if (cart.length === 0 || !user) return;
    setLoading(true);
    try {
      const platQty = cart.filter(i => i.name === 'Plat du Jour').length;
      await fetch(`http://localhost:8080/api/checkout?total=${cartTotal}&platDuJourQty=${platQty}&userId=${user.userId}`, { method: 'POST' });
      setCart([]);
      fetchEvents();
    } catch (e) {
      alert("Erreur de connexion avec l'API Java.");
    }
    setLoading(false);
  };

  const submitPayment = async (orderId, action) => {
    try {
      await fetch(`http://localhost:8080/api/payment?orderId=${orderId}&action=${action}`, { method: 'POST' });
      fetchEvents();
    } catch (e) {
      alert("Erreur de connexion avec l'API Java.");
    }
  };

  const orders = {};
  events.forEach(e => {
    if (!e.orderId) return;
    if (!orders[e.orderId]) {
      orders[e.orderId] = { id: e.orderId, steps: [], failed: false, outOfStock: false };
    }
    orders[e.orderId].steps.push(e.topic);
    if (e.topic === 'payment.failed') orders[e.orderId].failed = true;
    if (e.topic === 'order.out_of_stock') orders[e.orderId].outOfStock = true;
  });

  const sortedOrders = Object.values(orders).reverse();

  return (
    <div className="app-container">
      <header>
        <div>
          <h1>🍔 <span>Fast</span>Delivery</h1>
          <div style={{ color: 'var(--text-secondary)' }}>
            Propulsé par Java Event-Driven Architecture
          </div>
        </div>
      </header>

      <div className="main-content">
        <div className="left-panel">
          {!user ? (
            <div className="glass menu-section" style={{ padding: '2rem' }}>
              <h2>Inscription</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>Inscrivez-vous pour commander et recevoir vos reçus par email.</p>
              <form onSubmit={registerUser} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <input
                  type="text"
                  placeholder="Votre Nom"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  style={{ padding: '0.8rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.2)', color: '#fff' }}
                  required
                />
                <input
                  type="email"
                  placeholder="Votre Email (ex: client@mail.com)"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  style={{ padding: '0.8rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.2)', color: '#fff' }}
                  required
                />
                <button
                  type="submit"
                  className="checkout-btn"
                  style={{ marginTop: '0.5rem' }}
                  disabled={loading}
                >
                  {loading ? 'Inscription...' : "S'inscrire"}
                </button>
              </form>
            </div>
          ) : (
            <div className="glass menu-section" style={{ marginBottom: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h2>Menu</h2>
                <div style={{ fontSize: '0.9rem', color: 'var(--success-color)' }}>
                  👤 {user.name} ({user.email})
                </div>
              </div>
              <div className="menu-grid">
                {MENU_ITEMS.map(item => (
                  <div key={item.id} className="glass menu-item" onClick={() => addToCart(item)}>
                    <div className="menu-icon">{item.icon}</div>
                    <div className="menu-name">{item.name} {item.desc && <span style={{ fontSize: '0.8rem', color: 'var(--danger-color)' }}><br />{item.desc}</span>}</div>
                    <div className="menu-price">{item.price.toFixed(2)} €</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="orders-tracker">
            <h2>Suivi de Commandes (En Direct)</h2>
            {sortedOrders.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>Aucune commande en cours.</p>
            ) : (
              sortedOrders.map(order => {
                const hasPlaced = order.steps.includes('order.placed');
                const hasReserved = order.steps.includes('inventory.reserved');
                const hasPaid = order.steps.includes('payment.done');
                const hasShipped = order.steps.includes('order.shipped');
                const hasDelivered = order.steps.includes('delivery.completed');

                let statusText = "En attente...";
                let cardClass = "glass order-card";

                if (order.failed) { statusText = "Paiement Refusé ❌"; cardClass += " failed"; }
                else if (order.outOfStock) { statusText = "Rupture de Stock ⚠️"; cardClass += " failed"; }
                else if (hasDelivered) { statusText = "Livrée ✅"; cardClass += " delivered"; }
                else if (hasShipped) { statusText = "En route 🛵"; }
                else if (hasPaid) { statusText = "Paiement validé 💳"; }
                else if (hasReserved) { statusText = "Stock validé 📦"; }
                else if (hasPlaced) { statusText = "Commande Reçue 📝"; }

                return (
                  <div key={order.id} className={cardClass}>
                    <div className="order-header">
                      <span className="order-id">#{order.id.split('_')[1]}</span>
                      <span className="order-status" style={{
                        color: (order.failed || order.outOfStock) ? 'var(--danger-color)' : (hasDelivered ? 'var(--success-color)' : 'var(--accent-color)')
                      }}>{statusText}</span>
                    </div>

                    {!(order.failed && !order.outOfStock) && (
                      <div className="status-steps" style={{ marginTop: '1rem', overflowX: 'auto', paddingBottom: '1rem' }}>
                        <div className={`step ${hasPlaced ? 'active' : ''}`}>
                          <div className="step-icon">📝</div>
                          <div className="step-label">Reçue</div>
                        </div>
                        <div className={`step ${order.outOfStock ? 'active failed-step' : (hasReserved ? 'active' : '')}`}>
                          <div className="step-icon">{order.outOfStock ? '❌' : '📦'}</div>
                          <div className="step-label" style={{ color: order.outOfStock ? 'var(--danger-color)' : 'inherit' }}>
                            {order.outOfStock ? 'Épuisé' : 'Stock'}
                          </div>
                        </div>
                        <div className={`step ${hasPaid ? 'active' : ''}`} style={{ opacity: order.outOfStock ? 0.1 : undefined }}>
                          <div className="step-icon">💳</div>
                          <div className="step-label">Payée</div>
                        </div>
                        <div className={`step ${hasShipped ? 'active' : ''}`} style={{ opacity: order.outOfStock ? 0.1 : undefined }}>
                          <div className="step-icon">🛵</div>
                          <div className="step-label">En route</div>
                        </div>
                        <div className={`step ${hasDelivered ? 'active' : ''}`} style={{ opacity: order.outOfStock ? 0.1 : undefined }}>
                          <div className="step-icon">✅</div>
                          <div className="step-label">Livrée</div>
                        </div>
                      </div>
                    )}

                    {hasReserved && !hasPaid && !order.failed && !order.outOfStock && (
                      <div style={{ marginTop: '0.5rem', display: 'flex', gap: '1rem', justifyContent: 'center', paddingBottom: '1rem' }}>
                        <button onClick={() => submitPayment(order.id, 'approve')} style={{ background: 'var(--success-color)', color: '#fff', border: 'none', padding: '0.5rem 1rem', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>Valider Paiement</button>
                        <button onClick={() => submitPayment(order.id, 'reject')} style={{ background: 'var(--danger-color)', color: '#fff', border: 'none', padding: '0.5rem 1rem', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>Annuler</button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="right-panel">
          <div className="glass cart-section">
            <h2>Votre Panier</h2>
            <div className="cart-items">
              {cart.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '2rem' }}>Le panier est vide.</p>
              ) : (
                cart.map((item, idx) => (
                  <div key={idx} className="cart-item">
                    <span>{item.icon} {item.name}</span>
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                      <span>{item.price.toFixed(2)} €</span>
                      <button
                        onClick={() => removeFromCart(idx)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--danger-color)', cursor: 'pointer', fontSize: '1rem', padding: '0 5px' }}
                        title="Retirer"
                      >❌</button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="cart-total">
              <span>Total</span>
              <span>{cartTotal.toFixed(2)} €</span>
            </div>

            <button
              className="checkout-btn"
              disabled={cart.length === 0 || loading || !user}
              onClick={checkout}
            >
              {!user ? 'Inscrivez-vous pour commander' : (loading ? 'Traitement...' : 'Commander')}
            </button>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center', marginTop: '1rem' }}>
              *Les commandes &gt; 1000€ simuleront un paiement refusé.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App