const dayjs = require('dayjs');
const Email = require('../models/Email');
const Social = require('../models/Social');
const Referral = require('../models/Referral');
const Click = require('../models/Click');
const Purchase = require('../models/Purchase');

async function getMetrics() {
  const now = dayjs();
  const last24h = now.subtract(24, 'hours').toDate();

  // Get counts
  const [
    subscriberCount,
    socialCount,
    referralCount,
    clickCount,
    purchaseCount,
    last24hPurchases,
    topReferrers
  ] = await Promise.all([
    Email.countDocuments(),
    Social.countDocuments(),
    Referral.countDocuments(),
    Click.countDocuments(),
    Purchase.countDocuments(),
    Purchase.countDocuments({ timestamp: { $gte: last24h } }),
    getTopReferrers(10)
  ]);

  return {
    counts: {
      subscribers: subscriberCount,
      socials: socialCount,
      referrals: referralCount,
      clicks: clickCount,
      purchases: purchaseCount
    },
    last24hPurchases,
    topReferrers
  };
}

async function getTopReferrers(limit = 10) {
  return await Purchase.aggregate([
    {
      $group: {
        _id: '$code',
        purchaseCount: { $sum: 1 },
        totalAmount: { $sum: { $toDouble: '$amountUsdtUnits' } }
      }
    },
    {
      $lookup: {
        from: 'referrals',
        localField: '_id',
        foreignField: 'code',
        as: 'referral'
      }
    },
    {
      $unwind: '$referral'
    },
    {
      $project: {
        code: '$_id',
        referrer: '$referral.referrer',
        purchaseCount: 1,
        totalAmount: 1
      }
    },
    {
      $sort: { purchaseCount: -1 }
    },
    {
      $limit: limit
    }
  ]);
}

async function getReferralStats(search = '', page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const query = {};

  if (search) {
    // Search by wallet prefix or exact code match
    if (search.startsWith('0x')) {
      query.referrer = { $regex: `^${search}`, $options: 'i' };
    } else {
      query.code = search;
    }
  }

  const [referrals, total] = await Promise.all([
    Referral.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Referral.countDocuments(query)
  ]);

  // Get purchase stats for each referral
  const referralsWithStats = await Promise.all(
    referrals.map(async (referral) => {
      const [clickCount, purchaseCount, totalAmount] = await Promise.all([
        Click.countDocuments({ code: referral.code }),
        Purchase.countDocuments({ code: referral.code }),
        Purchase.aggregate([
          { $match: { code: referral.code } },
          { $group: { _id: null, total: { $sum: { $toDouble: '$amountUsdtUnits' } } } }
        ]).then(result => result[0]?.total || 0)
      ]);

      return {
        ...referral,
        stats: {
          clicks: clickCount,
          purchases: purchaseCount,
          totalAmount: totalAmount.toString()
        }
      };
    })
  );

  return {
    referrals: referralsWithStats,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
}

module.exports = {
  getMetrics,
  getTopReferrers,
  getReferralStats
};
