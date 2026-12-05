import type { InvestigationCase, InvestigationMessageInput } from '../types.ts';

export const FICTIONAL_DEMO_CASE: InvestigationCase = {
  id: 'demo-indian-parcel-scam',
  title: 'Fictional Case: Multi-Channel Indian Parcel Delivery Scam',
  createdAt: '2026-12-04T09:15:00+05:30',
  isFictionalDemo: true,
  demoDisclaimer:
    'FICTIONAL SAMPLE DATA: All phone numbers, UPI IDs, tracking numbers, and domains below are synthetic examples created for scam awareness demonstration.',
  analysisSource: 'fictional-demo-baseline',
  analysisPipeline: 'Two-stage per-message extraction + cross-message comparison',
  duplicateNotices: [],
  messages: [
    {
      id: 'msg-1',
      label: 'MSG-01',
      channel: 'SMS',
      sender: 'VM-INDPST',
      receivedAt: '2026-12-03 10:14 IST',
      content:
        'India Post Alert: Your Speed Post parcel IN-SP88421904 is held at Delhi Hub due to incomplete address. Pay ₹49 re-delivery fee within 12 hrs at https://indiapost-parcel-kyc.example/pay?ref=IN-SP88421904 or call +91-98000-00142 to avoid return.',
    },
    {
      id: 'msg-2',
      label: 'MSG-02',
      channel: 'WhatsApp',
      sender: '+91-98000-00142',
      receivedAt: '2026-12-03 14:40 IST',
      content:
        'Unexpected Parcel Dispatch Confirmation: Order OD-49281744 (Ref IN-SP88421904). Cash-on-delivery customs verification of ₹1,499 is pending before doorstep delivery. Approve UPI collect request to parcel.verify.demo@okicici or call dispatch +91-98000-00142 within 2 hours to avoid penalty.',
    },
    {
      id: 'msg-3',
      label: 'MSG-03',
      channel: 'Delivery Notification',
      sender: 'alerts@bluedart-track.example',
      receivedAt: '2026-12-04 09:05 IST',
      content:
        'Blue Dart Express Final Reminder: Shipment AWB 774920118 failed delivery. Update Aadhaar & address KYC immediately at https://indiapost-parcel-kyc.example/track/774920118 and pay ₹25 verification charge. Do not ignore this urgent notice.',
    },
  ],
  extractions: [
    {
      messageId: 'msg-1',
      clarityStatus: 'clear',
      summary:
        'SMS referencing India Post / Speed Post claims parcel IN-SP88421904 is held at Delhi Hub and asks for a ₹49 re-delivery fee via a lookalike link or callback phone number.',
      riskLevel: 'critical',
      messageRiskScore: 86,
      phoneNumbers: [
        {
          value: '+91-98000-00142',
          normalized: '+919800000142',
          role: 'Callback helpline cited in SMS',
          evidenceQuote: 'call +91-98000-00142 to avoid return',
          evidenceLabel: 'Confirmed from message',
        },
      ],
      urlsAndDomains: [
        {
          url: 'https://indiapost-parcel-kyc.example/pay?ref=IN-SP88421904',
          domain: 'indiapost-parcel-kyc.example',
          isSuspiciousLookalike: true,
          reason:
            'Domain combines "indiapost", "parcel", and "kyc" instead of official indiapost.gov.in; external registration is not verified.',
          evidenceQuote: 'https://indiapost-parcel-kyc.example/pay?ref=IN-SP88421904',
          evidenceLabel: 'Suspicious indicator',
        },
      ],
      mentionedBrands: [
        {
          name: 'India Post / Speed Post',
          likelyImpersonated: true,
          context: 'Sender header and text reference India Post and Speed Post.',
          evidenceQuote: 'India Post Alert: Your Speed Post parcel IN-SP88421904',
          evidenceLabel: 'AI-generated hypothesis',
        },
      ],
      paymentRequests: [
        {
          id: 'pay-msg1-49',
          amount: '₹49',
          currency: 'INR',
          method: 'Web Payment Link',
          recipientIdentifier: 'indiapost-parcel-kyc.example',
          reason: 'Re-delivery fee',
          evidenceQuote: 'Pay ₹49 re-delivery fee within 12 hrs',
          evidenceLabel: 'Confirmed from message',
        },
      ],
      orderReferences: [
        {
          referenceId: 'IN-SP88421904',
          context: 'Parcel reference ID cited in text',
          evidenceQuote: 'Speed Post parcel IN-SP88421904',
          evidenceLabel: 'Confirmed from message',
        },
      ],
      suspiciousInstructions: [
        {
          instruction: 'Pay ₹49 re-delivery fee via external link within 12 hours',
          riskReason:
            'Low-fee payment links on unofficial domains are commonly used to capture card or UPI credentials.',
          evidenceQuote:
            'Pay ₹49 re-delivery fee within 12 hrs at https://indiapost-parcel-kyc.example/pay?ref=IN-SP88421904',
          evidenceLabel: 'Suspicious indicator',
        },
      ],
      urgencyAndImpersonation: [
        {
          type: 'urgency',
          phrase: 'within 12 hrs ... to avoid return',
          explanation: 'Short countdown pressures immediate action before verification.',
          evidenceLabel: 'Suspicious indicator',
        },
        {
          type: 'impersonation',
          phrase: 'India Post Alert: Your Speed Post parcel',
          explanation: 'Brand name appears alongside an unofficial domain and mobile helpline.',
          evidenceLabel: 'AI-generated hypothesis',
        },
      ],
      scamCategories: [
        'Parcel Delivery Fee Phishing',
        'Suspected Brand Impersonation',
      ],
      unverifiedClaims: [
        'Claims parcel IN-SP88421904 is held at Delhi Hub due to incomplete address (not verified against official India Post tracking).',
      ],
    },
    {
      messageId: 'msg-2',
      clarityStatus: 'clear',
      summary:
        'WhatsApp message quoting tracking ID IN-SP88421904 and phone +91-98000-00142 demands ₹1,499 UPI collect approval under a 2-hour penalty threat.',
      riskLevel: 'critical',
      messageRiskScore: 91,
      phoneNumbers: [
        {
          value: '+91-98000-00142',
          normalized: '+919800000142',
          role: 'WhatsApp sender and cited dispatch phone number',
          evidenceQuote: 'call dispatch +91-98000-00142 within 2 hours',
          evidenceLabel: 'Confirmed from message',
        },
      ],
      urlsAndDomains: [],
      mentionedBrands: [],
      paymentRequests: [
        {
          id: 'pay-msg2-1499',
          amount: '₹1,499',
          currency: 'INR',
          method: 'UPI Collect Request',
          recipientIdentifier: 'parcel.verify.demo@okicici',
          reason: 'Cash-on-delivery customs verification',
          evidenceQuote:
            'customs verification of ₹1,499 is pending ... Approve UPI collect request to parcel.verify.demo@okicici',
          evidenceLabel: 'Confirmed from message',
        },
      ],
      orderReferences: [
        {
          referenceId: 'IN-SP88421904',
          context: 'Parcel reference ID cited in text',
          evidenceQuote: 'Order OD-49281744 (Ref IN-SP88421904)',
          evidenceLabel: 'Confirmed from message',
        },
        {
          referenceId: 'OD-49281744',
          context: 'Order ID cited in text',
          evidenceQuote: 'Order OD-49281744',
          evidenceLabel: 'Confirmed from message',
        },
      ],
      suspiciousInstructions: [
        {
          instruction: 'Approve a UPI collect request for ₹1,499',
          riskReason:
            'Approving a UPI collect request authorizes an outgoing debit; legitimate deliveries do not require blind UPI PIN entry for verification.',
          evidenceQuote: 'Approve UPI collect request to parcel.verify.demo@okicici',
          evidenceLabel: 'Suspicious indicator',
        },
      ],
      urgencyAndImpersonation: [
        {
          type: 'pressure',
          phrase: 'within 2 hours to avoid penalty',
          explanation: 'Threatens an unspecified penalty with a tight 2-hour deadline.',
          evidenceLabel: 'Suspicious indicator',
        },
      ],
      scamCategories: [
        'UPI Collect / Payment Fraud',
        'Unexpected Parcel / COD Scam',
      ],
      unverifiedClaims: [
        'Claims unexpected order OD-49281744 requires ₹1,499 customs verification and threatens penalty (unverified).',
      ],
    },
    {
      messageId: 'msg-3',
      clarityStatus: 'clear',
      summary:
        'Delivery notification referencing Blue Dart Express links to the same indiapost-parcel-kyc.example domain seen in MSG-01 while requesting Aadhaar KYC and ₹25.',
      riskLevel: 'critical',
      messageRiskScore: 89,
      phoneNumbers: [],
      urlsAndDomains: [
        {
          url: 'https://indiapost-parcel-kyc.example/track/774920118',
          domain: 'indiapost-parcel-kyc.example',
          isSuspiciousLookalike: true,
          reason:
            'URL domain uses India Post keywords despite the message claiming to be from Blue Dart Express.',
          evidenceQuote: 'https://indiapost-parcel-kyc.example/track/774920118',
          evidenceLabel: 'Suspicious indicator',
        },
        {
          url: 'alerts@bluedart-track.example',
          domain: 'bluedart-track.example',
          isSuspiciousLookalike: true,
          reason:
            'Sender domain mimics Blue Dart branding rather than official bluedart.com; ownership unverified.',
          evidenceQuote: 'Sender: alerts@bluedart-track.example',
          evidenceLabel: 'Suspicious indicator',
        },
      ],
      mentionedBrands: [
        {
          name: 'Blue Dart Express',
          likelyImpersonated: true,
          context: 'Message claims to be a final reminder from Blue Dart Express.',
          evidenceQuote: 'Blue Dart Express Final Reminder: Shipment AWB 774920118',
          evidenceLabel: 'AI-generated hypothesis',
        },
      ],
      paymentRequests: [
        {
          id: 'pay-msg3-25',
          amount: '₹25',
          currency: 'INR',
          method: 'Web Payment Link',
          recipientIdentifier: 'indiapost-parcel-kyc.example',
          reason: 'Address & Aadhaar verification charge',
          evidenceQuote: 'pay ₹25 verification charge',
          evidenceLabel: 'Confirmed from message',
        },
      ],
      orderReferences: [
        {
          referenceId: 'AWB 774920118',
          context: 'Shipment tracking ID cited in text',
          evidenceQuote: 'Shipment AWB 774920118',
          evidenceLabel: 'Confirmed from message',
        },
      ],
      suspiciousInstructions: [
        {
          instruction: 'Submit Aadhaar & address KYC and pay ₹25 on external tracking page',
          riskReason:
            'Requests sensitive Aadhaar identity data alongside a ₹25 payment on a mismatched domain.',
          evidenceQuote:
            'Update Aadhaar & address KYC immediately at https://indiapost-parcel-kyc.example/track/774920118 and pay ₹25 verification charge',
          evidenceLabel: 'Suspicious indicator',
        },
      ],
      urgencyAndImpersonation: [
        {
          type: 'urgency',
          phrase: 'Final Reminder ... immediately ... Do not ignore this urgent notice',
          explanation: 'Stacked urgency cues push immediate compliance.',
          evidenceLabel: 'Suspicious indicator',
        },
        {
          type: 'impersonation',
          phrase: 'Blue Dart Express Final Reminder',
          explanation:
            'Claims Blue Dart identity while linking to an India Post-themed lookalike URL.',
          evidenceLabel: 'AI-generated hypothesis',
        },
      ],
      scamCategories: [
        'Parcel Delivery Fee Phishing',
        'Aadhaar / KYC Credential Harvesting',
        'Suspected Brand Impersonation',
      ],
      unverifiedClaims: [
        'Claims shipment AWB 774920118 failed delivery and requires Aadhaar KYC verification (not verified).',
      ],
    },
  ],
  nodes: [
    {
      id: 'msg-1',
      type: 'message',
      label: 'MSG-01 · SMS',
      sublabel: 'Sender: VM-INDPST',
      riskLevel: 'critical',
      confidence: 'Confirmed from message',
      sourceMessageIds: ['msg-1'],
      details:
        'SMS claiming Speed Post parcel IN-SP88421904 is held at Delhi Hub and asking for a ₹49 re-delivery fee.',
      metadata: [
        { key: 'Channel', value: 'SMS' },
        { key: 'Sender', value: 'VM-INDPST' },
        { key: 'Timestamp', value: '2026-12-03 10:14 IST' },
        { key: 'Order Ref', value: 'IN-SP88421904' },
      ],
    },
    {
      id: 'msg-2',
      type: 'message',
      label: 'MSG-02 · WhatsApp',
      sublabel: 'Sender: +91-98000-00142',
      riskLevel: 'critical',
      confidence: 'Confirmed from message',
      sourceMessageIds: ['msg-2'],
      details:
        'WhatsApp confirmation for Order OD-49281744 / Ref IN-SP88421904 requesting ₹1,499 via UPI collect.',
      metadata: [
        { key: 'Channel', value: 'WhatsApp' },
        { key: 'Sender', value: '+91-98000-00142' },
        { key: 'Timestamp', value: '2026-12-03 14:40 IST' },
        { key: 'Order Refs', value: 'OD-49281744, IN-SP88421904' },
      ],
    },
    {
      id: 'msg-3',
      type: 'message',
      label: 'MSG-03 · Delivery Alert',
      sublabel: 'alerts@bluedart-track.example',
      riskLevel: 'critical',
      confidence: 'Confirmed from message',
      sourceMessageIds: ['msg-3'],
      details:
        'Delivery alert claiming Blue Dart shipment AWB 774920118 failed delivery, asking for Aadhaar KYC and ₹25.',
      metadata: [
        { key: 'Channel', value: 'Delivery Notification' },
        { key: 'Sender', value: 'alerts@bluedart-track.example' },
        { key: 'Timestamp', value: '2026-12-04 09:05 IST' },
        { key: 'Order Ref', value: 'AWB 774920118' },
      ],
    },
    {
      id: 'phone-919800000142',
      type: 'phone',
      label: '+91-98000-00142',
      sublabel: 'Shared Contact / Sender (Ownership Not Verified)',
      riskLevel: 'high',
      confidence: 'Confirmed from message',
      sourceMessageIds: ['msg-1', 'msg-2'],
      details:
        'Phone string appears both as a callback helpline in MSG-01 and as WhatsApp sender / dispatch contact in MSG-02. Registered subscriber ownership is not verified.',
      metadata: [
        { key: 'Normalized', value: '+919800000142' },
        { key: 'Linked Messages', value: 'MSG-01, MSG-02' },
        { key: 'Ownership', value: 'Not verified externally' },
      ],
    },
    {
      id: 'web-indiapost-parcel-kyc',
      type: 'website',
      label: 'indiapost-parcel-kyc.example',
      sublabel: 'Shared Lookalike Domain (Suspicious Indicator)',
      riskLevel: 'critical',
      confidence: 'Suspicious indicator',
      sourceMessageIds: ['msg-1', 'msg-3'],
      details:
        'Domain appears in both MSG-01 and MSG-03 despite differing claimed courier brands. Domain WHOIS/ownership is not verified externally.',
      metadata: [
        { key: 'Domain', value: 'indiapost-parcel-kyc.example' },
        { key: 'Linked Messages', value: 'MSG-01, MSG-03' },
        { key: 'External Verification', value: 'Not verified' },
      ],
    },
    {
      id: 'web-bluedart-track',
      type: 'website',
      label: 'bluedart-track.example',
      sublabel: 'Lookalike Sender Domain (Suspicious Indicator)',
      riskLevel: 'high',
      confidence: 'Suspicious indicator',
      sourceMessageIds: ['msg-3'],
      details:
        'Sender email domain used in MSG-03 mimicking Blue Dart branding; legitimacy is not verified externally.',
      metadata: [
        { key: 'Domain', value: 'bluedart-track.example' },
        { key: 'Linked Messages', value: 'MSG-03' },
      ],
    },
    {
      id: 'org-india-post',
      type: 'organisation',
      label: 'India Post / Speed Post',
      sublabel: 'Mentioned Brand (Not Verified)',
      riskLevel: 'medium',
      confidence: 'Not verified',
      sourceMessageIds: ['msg-1'],
      details:
        'Organisation name referenced in MSG-01. Mentioning a courier name does not verify authentic origin or link messages to the same perpetrator.',
      metadata: [
        { key: 'Verification', value: 'Not verified externally' },
        { key: 'Impersonation Hypothesis', value: 'AI-generated hypothesis' },
      ],
    },
    {
      id: 'org-blue-dart',
      type: 'organisation',
      label: 'Blue Dart Express',
      sublabel: 'Mentioned Brand (Not Verified)',
      riskLevel: 'medium',
      confidence: 'Not verified',
      sourceMessageIds: ['msg-3'],
      details:
        'Organisation name referenced in MSG-03, paired with an unrelated India Post-themed lookalike URL.',
      metadata: [
        { key: 'Verification', value: 'Not verified externally' },
        { key: 'Impersonation Hypothesis', value: 'AI-generated hypothesis' },
      ],
    },
    {
      id: 'pay-49-redelivery',
      type: 'payment',
      label: '₹49 Re-delivery Fee',
      sublabel: 'Web Link Payment',
      riskLevel: 'high',
      confidence: 'Confirmed from message',
      sourceMessageIds: ['msg-1'],
      details: 'Payment demand extracted verbatim from MSG-01.',
      metadata: [
        { key: 'Amount', value: '₹49 INR' },
        { key: 'Method', value: 'External Link' },
      ],
    },
    {
      id: 'pay-1499-upi',
      type: 'payment',
      label: '₹1,499 UPI Collect',
      sublabel: 'parcel.verify.demo@okicici',
      riskLevel: 'critical',
      confidence: 'Confirmed from message',
      sourceMessageIds: ['msg-2'],
      details: 'UPI collect demand extracted verbatim from MSG-02.',
      metadata: [
        { key: 'Amount', value: '₹1,499 INR' },
        { key: 'UPI ID', value: 'parcel.verify.demo@okicici' },
      ],
    },
    {
      id: 'pay-25-kyc',
      type: 'payment',
      label: '₹25 KYC Charge',
      sublabel: 'Web Link + Aadhaar Harvest',
      riskLevel: 'high',
      confidence: 'Confirmed from message',
      sourceMessageIds: ['msg-3'],
      details: 'Payment demand extracted verbatim from MSG-03.',
      metadata: [
        { key: 'Amount', value: '₹25 INR' },
        { key: 'Method', value: 'External Link' },
      ],
    },
    {
      id: 'pat-delivery-phish',
      type: 'pattern',
      label: 'Parcel Fee Phishing',
      sublabel: 'Micro-fee + Lookalike Tracking Lure',
      riskLevel: 'critical',
      confidence: 'Suspicious indicator',
      sourceMessageIds: ['msg-1', 'msg-3'],
      details:
        'Requests ₹25–₹49 fees on unofficial courier lookalike domains alongside address/Aadhaar inputs.',
      metadata: [
        { key: 'Observed In', value: 'MSG-01, MSG-03' },
        { key: 'Evidence Label', value: 'Suspicious indicator' },
      ],
    },
    {
      id: 'pat-upi-collect',
      type: 'pattern',
      label: 'UPI Collect Trap',
      sublabel: 'Approve-to-Verify Pressure',
      riskLevel: 'critical',
      confidence: 'Suspicious indicator',
      sourceMessageIds: ['msg-2'],
      details:
        'Pressures recipient to approve an incoming ₹1,499 UPI collect request under a 2-hour penalty warning.',
      metadata: [
        { key: 'Observed In', value: 'MSG-02' },
        { key: 'Evidence Label', value: 'Suspicious indicator' },
      ],
    },
  ],
  edges: [
    {
      id: 'e-m1-phone',
      source: 'msg-1',
      target: 'phone-919800000142',
      relationshipType: 'cites_phone',
      label: 'Cites helpline',
      evidenceQuote: 'or call +91-98000-00142 to avoid return.',
      sourceMessageId: 'msg-1',
      confidence: 'Confirmed from message',
    },
    {
      id: 'e-m2-phone',
      source: 'msg-2',
      target: 'phone-919800000142',
      relationshipType: 'sent_from_and_cites_phone',
      label: 'Sender & dispatch phone',
      evidenceQuote: 'Sender: +91-98000-00142 · "call dispatch +91-98000-00142"',
      sourceMessageId: 'msg-2',
      confidence: 'Confirmed from message',
    },
    {
      id: 'e-m1-web',
      source: 'msg-1',
      target: 'web-indiapost-parcel-kyc',
      relationshipType: 'links_to_domain',
      label: 'Links to domain',
      evidenceQuote: 'https://indiapost-parcel-kyc.example/pay?ref=IN-SP88421904',
      sourceMessageId: 'msg-1',
      confidence: 'Confirmed from message',
    },
    {
      id: 'e-m3-web',
      source: 'msg-3',
      target: 'web-indiapost-parcel-kyc',
      relationshipType: 'links_to_domain',
      label: 'Links to same domain',
      evidenceQuote: 'https://indiapost-parcel-kyc.example/track/774920118',
      sourceMessageId: 'msg-3',
      confidence: 'Confirmed from message',
    },
    {
      id: 'e-m3-sender-web',
      source: 'msg-3',
      target: 'web-bluedart-track',
      relationshipType: 'sender_domain',
      label: 'Sender domain',
      evidenceQuote: 'Sender: alerts@bluedart-track.example',
      sourceMessageId: 'msg-3',
      confidence: 'Confirmed from message',
    },
    {
      id: 'e-m1-org',
      source: 'msg-1',
      target: 'org-india-post',
      relationshipType: 'mentions_brand',
      label: 'Mentions brand',
      evidenceQuote: 'India Post Alert: Your Speed Post parcel IN-SP88421904',
      sourceMessageId: 'msg-1',
      confidence: 'Not verified',
      cautionNote:
        'Mentioning an organisation name is not verified as authentic and never links messages to the same perpetrator.',
    },
    {
      id: 'e-m3-org',
      source: 'msg-3',
      target: 'org-blue-dart',
      relationshipType: 'mentions_brand',
      label: 'Mentions brand',
      evidenceQuote: 'Blue Dart Express Final Reminder: Shipment AWB 774920118',
      sourceMessageId: 'msg-3',
      confidence: 'Not verified',
      cautionNote:
        'Brand mention is not verified externally; notice the mismatch with the indiapost-parcel-kyc.example link.',
    },
    {
      id: 'e-m1-pay',
      source: 'msg-1',
      target: 'pay-49-redelivery',
      relationshipType: 'demands_payment',
      label: 'Requests ₹49',
      evidenceQuote: 'Pay ₹49 re-delivery fee within 12 hrs',
      sourceMessageId: 'msg-1',
      confidence: 'Confirmed from message',
    },
    {
      id: 'e-m2-pay',
      source: 'msg-2',
      target: 'pay-1499-upi',
      relationshipType: 'demands_payment',
      label: 'Requests ₹1,499 UPI',
      evidenceQuote: 'Approve UPI collect request to parcel.verify.demo@okicici',
      sourceMessageId: 'msg-2',
      confidence: 'Confirmed from message',
    },
    {
      id: 'e-m3-pay',
      source: 'msg-3',
      target: 'pay-25-kyc',
      relationshipType: 'demands_payment',
      label: 'Requests ₹25',
      evidenceQuote: 'and pay ₹25 verification charge',
      sourceMessageId: 'msg-3',
      confidence: 'Confirmed from message',
    },
    {
      id: 'e-m1-pat1',
      source: 'msg-1',
      target: 'pat-delivery-phish',
      relationshipType: 'exhibits_pattern',
      label: 'Exhibits pattern',
      evidenceQuote: 'Pay ₹49 re-delivery fee ... at https://indiapost-parcel-kyc.example/pay',
      sourceMessageId: 'msg-1',
      confidence: 'Suspicious indicator',
    },
    {
      id: 'e-m3-pat1',
      source: 'msg-3',
      target: 'pat-delivery-phish',
      relationshipType: 'exhibits_pattern',
      label: 'Exhibits pattern',
      evidenceQuote: 'Update Aadhaar & address KYC ... and pay ₹25 verification charge',
      sourceMessageId: 'msg-3',
      confidence: 'Suspicious indicator',
    },
    {
      id: 'e-m2-pat2',
      source: 'msg-2',
      target: 'pat-upi-collect',
      relationshipType: 'exhibits_pattern',
      label: 'Exhibits pattern',
      evidenceQuote: 'Approve UPI collect request to parcel.verify.demo@okicici ... within 2 hours',
      sourceMessageId: 'msg-2',
      confidence: 'Suspicious indicator',
    },
  ],
  report: {
    investigationSummary:
      'Individual analysis followed by cross-message comparison across three fictional courier messages identifies three direct technical overlaps: phone number +91-98000-00142 and parcel ID IN-SP88421904 link MSG-01 and MSG-02, while lookalike domain indiapost-parcel-kyc.example links MSG-01 and MSG-03 despite differing courier brand claims.',
    structuredSummary: {
      whatHappened:
        'Three fictional notifications arrived across SMS (MSG-01), WhatsApp (MSG-02), and a delivery alert (MSG-03), each claiming urgent delivery issues and asking for payments (₹49, ₹1,499 UPI collect, and ₹25) or Aadhaar KYC details.',
      importantEntities: [
        'Phone: +91-98000-00142 (Confirmed from MSG-01 and MSG-02)',
        'Domain: indiapost-parcel-kyc.example (Confirmed from MSG-01 and MSG-03)',
        'Sender Domain: bluedart-track.example (Confirmed from MSG-03)',
        'UPI ID: parcel.verify.demo@okicici requesting ₹1,499 (Confirmed from MSG-02)',
        'Order/Tracking IDs: IN-SP88421904, OD-49281744, AWB 774920118 (Confirmed from messages)',
      ],
      connectionsFound: [
        'MSG-01 and MSG-02 both cite phone number +91-98000-00142 and tracking ID IN-SP88421904 (Confirmed from message).',
        'MSG-01 (claiming India Post) and MSG-03 (claiming Blue Dart Express) both link to the exact domain indiapost-parcel-kyc.example (Confirmed from message).',
      ],
      suspiciousPatterns: [
        'Micro-fee delivery phishing (₹25–₹49) paired with lookalike courier URLs and Aadhaar KYC requests.',
        'UPI collect approval pressure demanding ₹1,499 within 2 hours to avoid an unspecified penalty.',
        'Brand-to-domain mismatch in MSG-03 (Blue Dart text pointing to an India Post-themed domain).',
      ],
      missingInformation: [
        'Subscriber ownership of +91-98000-00142 is not verified externally.',
        'Domain registration (WHOIS) and hosting legitimacy for indiapost-parcel-kyc.example and bluedart-track.example are not verified.',
        'Actual shipment status for IN-SP88421904, OD-49281744, and AWB 774920118 has not been checked on official courier portals.',
      ],
      recommendedSafeNextSteps: [
        'Do not click any links or approve the ₹1,499 UPI collect request.',
        'Independently check official apps or manually visit indiapost.gov.in / bluedart.com if expecting a parcel.',
        'Report suspicious numbers or links on Chakshu (sancharsaathi.gov.in), or call 1930 if any money was lost.',
      ],
    },
    sharedIndicators: [
      {
        indicator: '+91-98000-00142',
        entityType: 'Phone Number',
        sharedAcrossMessageIds: ['msg-1', 'msg-2'],
        isHardIndicator: true,
        evidenceLabel: 'Confirmed from message',
        evidenceQuotes: [
          'MSG-01: "call +91-98000-00142 to avoid return"',
          'MSG-02: "Sender: +91-98000-00142" & "call dispatch +91-98000-00142"',
        ],
        significance:
          'Exact telephone number cited in MSG-01 and used as WhatsApp sender/dispatch contact in MSG-02.',
        cautionNote:
          'Phone number string overlap is confirmed from the messages; subscriber ownership is not verified externally.',
      },
      {
        indicator: 'indiapost-parcel-kyc.example',
        entityType: 'Website / Domain',
        sharedAcrossMessageIds: ['msg-1', 'msg-3'],
        isHardIndicator: true,
        evidenceLabel: 'Confirmed from message',
        evidenceQuotes: [
          'MSG-01: "https://indiapost-parcel-kyc.example/pay?ref=IN-SP88421904"',
          'MSG-03: "https://indiapost-parcel-kyc.example/track/774920118"',
        ],
        significance:
          'Exact lookalike domain appears in both MSG-01 (claiming India Post) and MSG-03 (claiming Blue Dart Express).',
        cautionNote:
          'Shared URL domain is confirmed verbatim; external domain ownership is not verified.',
      },
      {
        indicator: 'IN-SP88421904',
        entityType: 'Order / Tracking Reference',
        sharedAcrossMessageIds: ['msg-1', 'msg-2'],
        isHardIndicator: true,
        evidenceLabel: 'Confirmed from message',
        evidenceQuotes: [
          'MSG-01: "Speed Post parcel IN-SP88421904"',
          'MSG-02: "Order OD-49281744 (Ref IN-SP88421904)"',
        ],
        significance:
          'Identical tracking reference appears in both MSG-01 and MSG-02.',
        cautionNote:
          'Indicates both messages reference the same alleged parcel; parcel existence is not verified externally.',
      },
    ],
    suspiciousPatterns: [
      {
        id: 'pat-delivery-phish',
        name: 'Micro-Fee Parcel Phishing & Credential Harvesting',
        category: 'Parcel Delivery Fee Phishing',
        severity: 'critical',
        evidenceLabel: 'Suspicious indicator',
        description:
          'Uses small payment requests (₹25–₹49) and Aadhaar/address KYC requests on lookalike courier URLs.',
        messageIds: ['msg-1', 'msg-3'],
        evidenceQuotes: [
          'Pay ₹49 re-delivery fee within 12 hrs at https://indiapost-parcel-kyc.example/pay?ref=IN-SP88421904',
          'Update Aadhaar & address KYC immediately at https://indiapost-parcel-kyc.example/track/774920118 and pay ₹25 verification charge',
        ],
      },
      {
        id: 'pat-upi-collect',
        name: 'UPI Collect Approval Trap',
        category: 'UPI Collect / Payment Fraud',
        severity: 'critical',
        evidenceLabel: 'Suspicious indicator',
        description:
          'Pressures recipient to approve a ₹1,499 UPI collect request under a 2-hour penalty threat.',
        messageIds: ['msg-2'],
        evidenceQuotes: [
          'Approve UPI collect request to parcel.verify.demo@okicici or call dispatch +91-98000-00142 within 2 hours to avoid penalty.',
        ],
      },
    ],
    unverifiedClaims: [
      {
        claim: 'Speed Post parcel IN-SP88421904 is held at Delhi Hub due to incomplete address.',
        messageId: 'msg-1',
        evidenceLabel: 'Not verified',
        reasonUnverified:
          'No external India Post tracking verification was performed; assertion appears solely in SMS text.',
      },
      {
        claim: 'Order OD-49281744 requires ₹1,499 customs verification or penalty applies.',
        messageId: 'msg-2',
        evidenceLabel: 'Not verified',
        reasonUnverified:
          'No independent order or customs record exists in the evidence.',
      },
      {
        claim: 'Blue Dart shipment AWB 774920118 failed delivery and requires Aadhaar KYC.',
        messageId: 'msg-3',
        evidenceLabel: 'Not verified',
        reasonUnverified:
          'No external courier tracking check was performed; sender domain is unverified.',
      },
    ],
    riskAssessment: {
      overallRisk: 'critical',
      riskScore: 92,
      riskScoreExplanation:
        'Score reflects multiple converging risk signals confirmed in the messages: shared lookalike URLs across conflicting brand names, a shared callback/sender phone number, artificial countdown threats (2–12 hrs), Aadhaar KYC harvesting, and a ₹1,499 UPI collect demand.',
      riskScoreDisclaimer:
        'This 0–100 score measures observed suspicious indicators in the submitted text. It is not a definitive proof or guarantee that a message is fraudulent without external verification.',
      rationale:
        'Direct cross-message technical overlaps (phone number +91-98000-00142, domain indiapost-parcel-kyc.example, and tracking ID IN-SP88421904) connect escalating financial and identity-harvesting demands.',
      primaryThreats: [
        'Unauthorized bank debit via UPI collect approval or phishing checkout',
        'Aadhaar and residential address credential harvesting',
        'Follow-up social engineering via +91-98000-00142',
      ],
      potentialFinancialImpact:
        'Direct demands total ₹25–₹1,499, with elevated risk of wider account loss if UPI PIN or card credentials are submitted.',
    },
    safetyRecommendations: [
      {
        title: 'Do not click tracking links or enter UPI PIN',
        action:
          'Never approve a UPI collect request or enter your UPI PIN to receive, verify, or reschedule a parcel. Entering a PIN always authorizes an outgoing payment.',
        priority: 'Immediate',
      },
      {
        title: 'Verify parcels only on official portals',
        action:
          'Manually navigate to indiapost.gov.in or bluedart.com, or check the original e-commerce app directly.',
        priority: 'Immediate',
      },
      {
        title: 'Report suspicious numbers and phishing links',
        action:
          'Report fraudulent numbers and URLs on Sanchar Saathi Chakshu (sancharsaathi.gov.in). If money was debited, call 1930 immediately or report on cybercrime.gov.in.',
        priority: 'Recommended',
        indiaHelplineRef: '1930 · cybercrime.gov.in · sancharsaathi.gov.in',
      },
      {
        title: 'Protect Aadhaar and KYC documents',
        action:
          'Never upload Aadhaar images or OTPs via unverified delivery links. Consider locking Aadhaar biometrics in the official mAadhaar app.',
        priority: 'Preventive',
      },
    ],
  },
};

export const SAMPLE_MESSAGE_PRESETS: {
  id: string;
  title: string;
  description: string;
  messages: Omit<InvestigationMessageInput, 'id' | 'label'>[];
}[] = [
  {
    id: 'preset-parcel',
    title: 'Indian Parcel Delivery Scam (Fictional Demo)',
    description: '3 linked SMS, WhatsApp & courier notifications sharing phone & phishing domain.',
    messages: FICTIONAL_DEMO_CASE.messages.map(({ channel, sender, receivedAt, content }) => ({
      channel,
      sender,
      receivedAt,
      content,
    })),
  },
  {
    id: 'preset-kyc-utility',
    title: 'Electricity Disconnection & Bank KYC Trap (Fictional Sample)',
    description: '2 messages showing a fake power disconnection threat paired with a shared remote-access helpline.',
    messages: [
      {
        channel: 'SMS',
        sender: 'AD-PWRALT',
        receivedAt: '2026-12-04 11:20 IST',
        content:
          'FICTIONAL SAMPLE: Dear Consumer, your MSEDCL electricity power will be disconnected tonight at 9:30 PM because previous month bill was not updated. Immediately call our electricity officer on +91-98000-00911 or pay ₹10 update fee at https://bijli-bill-update.example/pay.',
      },
      {
        channel: 'WhatsApp',
        sender: '+91-98000-00911',
        receivedAt: '2026-12-04 11:45 IST',
        content:
          'FICTIONAL SAMPLE: Electricity Dept Verification Desk: Install QuickSupport app and share 9-digit code with officer +91-98000-00911 to stop meter disconnection, or complete ₹10 bill verification via UPI ID power.desk.demo@ybl within 30 minutes.',
      },
    ],
  },
];
