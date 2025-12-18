/**
 * NAVSO Health - Razorpay Payment Gateway
 * For UPI, Card, NetBanking, Wallets
 */

import Razorpay from 'razorpay';

export const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
