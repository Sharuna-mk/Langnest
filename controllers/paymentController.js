const stripe = require('stripe')(process.env.PAYMENT_KEY)
const User = require('../models/userModel')

// First configured client origin, used for Stripe redirect URLs
const clientBaseUrl = () =>
    (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/$/, '')

// Marks a paid checkout session's user as premium. Safe to run repeatedly:
// premiumSince is only set the first time and isPremium is simply set to true.
const grantPremium = async (userId) => {
    await User.updateOne({ _id: userId, premiumSince: null }, { $set: { premiumSince: new Date() } })
    return User.findByIdAndUpdate(userId, { isPremium: true }, { new: true })
}

const isPaidPremiumSession = (session) =>
    Boolean(session?.metadata?.userId) && session.mode === 'payment' && session.payment_status === 'paid'

//payment
exports.checkOutSession = async (req, res) => {
    try {
        const userId = req.payload.id;

        const line_items = [
            {
                price_data: {
                    currency: "inr",
                    product_data: {
                        name: "Langnest Premium",
                    },
                    unit_amount: 19900 // ₹199
                },
                quantity: 1
            }
        ]
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ["card"],
            mode: "payment",
            customer_email: req.payload.userMail || req.payload.usermail,
            success_url: `${clientBaseUrl()}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${clientBaseUrl()}/payment-error`,
            line_items,
            metadata: {
                userId
            }
        });
        res.status(200).json({ message: "success", sessionID: session.id, session })

    } catch (error) {
        console.error('checkOutSession failed:', error)
        res.status(500).json({ message: 'Could not start the payment. Try again.' })
    }
}

exports.updatePremium = async (req, res) => {
    try {
        const { sessionId } = req.body;
        if (typeof sessionId !== 'string' || !sessionId.startsWith('cs_')) {
            return res.status(400).json({ message: "Invalid payment session" });
        }

        const session = await stripe.checkout.sessions.retrieve(sessionId);

        // The session must belong to the signed-in user
        if (String(session.metadata?.userId) !== String(req.payload.id)) {
            return res.status(403).json({ message: "This payment does not belong to you" });
        }
        if (!isPaidPremiumSession(session)) {
            return res.status(400).json({ message: "Payment not completed" });
        }

        const updatedUser = await grantPremium(session.metadata.userId);
        return res.status(200).json({ message: "User upgraded to premium", updatedUser });
    } catch (error) {
        console.error('updatePremium failed:', error);
        res.status(500).json({ message: "Could not confirm your payment. Try again." });
    }
};

// Stripe calls this itself, so premium is granted even if the user closes the tab.
// Needs the raw body: index.js mounts it before express.json().
exports.stripeWebHook = async (req, res) => {
    let event;
    try {
        event = stripe.webhooks.constructEvent(
            req.body,
            req.headers["stripe-signature"],
            process.env.PAYMENT_WEBHOOK
        );
    } catch (error) {
        console.error('Stripe webhook signature check failed:', error.message);
        return res.status(400).send('Webhook Error');
    }

    try {
        if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
            const session = event.data.object;
            if (isPaidPremiumSession(session)) await grantPremium(session.metadata.userId);
        }
        res.json({ received: true });
    } catch (error) {
        console.error('Stripe webhook handling failed:', error);
        // 500 makes Stripe retry
        res.status(500).json({ message: 'Webhook handling failed' });
    }
};
