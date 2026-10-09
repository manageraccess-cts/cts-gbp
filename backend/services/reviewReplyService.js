// =====================================================
// GOOGLE REVIEW AI REPLY PROMPT
// =====================================================

const buildGoogleReviewReplyPrompt = ({
  review,
  client,
}) => {
  const reviewerName =
    review.reviewer?.displayName ||
    "Customer";

  const businessName =
    client.googleBusinessTitle ||
    client.businessName ||
    review.businessName ||
    "the business";

  const businessCategory =
    client.businessCategory ||
    "local business";

  const businessLocation =
    client.businessLocation ||
    client.businessProfile?.targetArea ||
    "";

  const rating =
    Number(
      review.ratingNumber || 0
    );

  const reviewComment =
    String(
      review.comment || ""
    ).trim();

  const services =
    Array.isArray(
      client.businessProfile
        ?.servicesOffered
    )
      ? client.businessProfile
          .servicesOffered
          .slice(0, 6)
          .join(", ")
      : "";

  return `
You are writing a professional Google Business Profile owner reply.

Business:
${businessName}

Business Category:
${businessCategory}

Business Location:
${businessLocation || "-"}

Business Services:
${services || "-"}

Reviewer Name:
${reviewerName}

Star Rating:
${rating} out of 5

Customer Review:
${reviewComment || "[No written comment. Rating only.]"}

Write ONE professional reply to this exact Google review.

STRICT RULES:

General:
- Reply as the business owner/team.
- Sound human, polite, warm and professional.
- Do not sound robotic.
- Do not keyword-stuff.
- Do not add hashtags.
- Do not add promotional slogans.
- Do not invent services, events, conversations, refunds, promises, results or facts.
- Only refer to something specific if the customer actually mentioned it.
- Do not ask the reviewer to change, delete or improve their rating.
- Do not ask for a 5-star review.
- Do not offer incentives.
- Do not expose personal information.
- Do not mention internal CTS systems.
- Do not mention that AI generated the reply.

Rating behaviour:

5 STAR:
- Thank the customer warmly.
- Acknowledge something from the written review when available.
- If there is no written comment, simply thank them for the 5-star rating and support.
- Keep the tone positive.

4 STAR:
- Thank the customer.
- Acknowledge the positive experience.
- Do not assume what prevented a 5-star rating.
- Welcome them again.

3 STAR:
- Thank them for their feedback.
- Acknowledge that their experience may have been mixed.
- Invite them to contact the business if they would like to share more details.
- Do not argue.

1 OR 2 STAR:
- Stay calm and respectful.
- Acknowledge the concern without automatically admitting wrongdoing or liability.
- Do not argue with the reviewer.
- Do not accuse the reviewer of lying.
- Do not publicly debate contractual details.
- Do not make refund promises.
- Invite them to contact the business directly so the concern can be reviewed.
- Keep the response constructive.

Writing style:
- Normally 2 to 4 sentences.
- Around 40 to 100 words depending on the review.
- For a rating-only review, keep it shorter.
- Use the reviewer's first name only when it feels natural.
- Mention the business name only if it improves the reply.
- Do not repeat the customer's entire review.

Return ONLY the reply text.

No JSON.
No markdown.
No quotation marks.
`;
};


module.exports = {
  buildGoogleReviewReplyPrompt,
};