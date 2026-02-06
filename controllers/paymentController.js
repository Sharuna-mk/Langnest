const stripe = require('stripe')(process.env.PAYMENT_KEY)
const User = require('../models/userModel')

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
            customer_email: req.payload.usermail,
            success_url: `http://localhost:5174/payment-success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: 'http://localhost:5174/payment-error',
            line_items,
            metadata: {
                userId
            }
        });
        res.status(200).json({ message: "success", sessionID: session.id, session })

    } catch (error) {
        res.status(500).json("Payment Error" + error)
    }
}

//to apply premium feature - error with end point

//exports.stripeWebHook = async (req, res) => {
//    const sig = req.headers["stripe-signature"] // security mechanism- to verify payment
//    let event;
//    try {
//        //verifies the webhook’s authenticity
//        event = stripe.webhooks.constructEvent(
//            req.body,
//            sig,
//            process.env.PAYMENT_WEBHOOK
//        );

//    } catch (error) {
//        return res.status(400).send(`Webhook Error: ${error}`);
//    }
//    //Checkout Session object
//    if (event.type === "checkout.session.completed") {
//        const session = event.data.object;
//        const userId = session.metadata.userId;


//        await User.findByIdAndUpdate(userId, {
//            isPremium: true,
//            premiumSince: new Date()
//        },{new:true})
          
//    }
//    console.log("EVENT:", event.type);
//     res.json({ received: true });
 

//}

exports.updatePremium = async (req, res) => {
    try {
        const { sessionId } = req.body;

        const session = await stripe.checkout.sessions.retrieve(sessionId);
        const userId = session.metadata.userId;

        if (session.payment_status === "paid") {
          const updatedUser=   await User.findByIdAndUpdate(userId, { isPremium: true }, { new: true });
            return res.status(200).json({ message: "User upgraded to premium" ,updatedUser});
        } else {
            return res.status(400).json({ message: "Payment not completed" });
        }
    } catch (error) {
        res.status(500).json({ message: "Error updating premium", error });
    }
};
