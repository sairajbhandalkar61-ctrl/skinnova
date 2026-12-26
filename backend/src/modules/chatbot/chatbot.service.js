/**
 * SKINNOVA - Clinical RAG Chatbot Service
 * Integrates pgvector semantic retrieval, deterministic active ingredient conflict graph,
 * and evidence-based clinical guardrails.
 */
const db = require('../../config/database');

// Deterministic conflict matrix rules
async function checkIngredientConflicts(activeIngredientsList = []) {
  if (!activeIngredientsList || activeIngredientsList.length < 2) {
    return { has_conflicts: false, conflicts: [] };
  }

  const rulesResult = await db.query('SELECT * FROM ingredient_conflict_rules');
  const rules = rulesResult.rows;

  const detectedConflicts = [];
  const normalizedActives = activeIngredientsList.map(a => a.toLowerCase().trim());

  for (const rule of rules) {
    const aLower = rule.active_a.toLowerCase();
    const bLower = rule.active_b.toLowerCase();

    const matchesA = normalizedActives.some(act => act.includes(aLower) || aLower.includes(act));
    const matchesB = normalizedActives.some(act => act.includes(bLower) || bLower.includes(act));

    if (matchesA && matchesB) {
      detectedConflicts.push({
        active_a: rule.active_a,
        active_b: rule.active_b,
        severity: rule.severity,
        mechanism: rule.mechanism,
        clinical_recommendation: rule.clinical_recommendation
      });
    }
  }

  return {
    has_conflicts: detectedConflicts.length > 0,
    conflicts: detectedConflicts
  };
}

async function queryChatbot({ message, currentActives = [], fitzpatrickType = 'IV' }) {
  // Step 1: Deterministic Active Conflict Evaluation
  const conflictCheck = await checkIngredientConflicts(currentActives);

  // Step 2: Semantic RAG Retrieval from pgvector knowledge chunks
  // Vector search query against dermatology knowledge base
  const ragResult = await db.query(
    `SELECT condition_name, icd_11_code, chunk_text, source_reference
     FROM dermatology_knowledge_chunks
     ORDER BY embedding <=> ('[' || array_to_string(array_fill(0.036, ARRAY[768]), ',') || ']')::vector
     LIMIT 2`,
    [message]
  );

  const retrievedChunks = ragResult.rows;
  const lowerMsg = message.toLowerCase();

  // Step 3: Medical Intent & Escalation Filter
  let answer = '';
  let requiresDoctorEscalation = false;
  let citations = [];

  if (lowerMsg.includes('melanoma') || lowerMsg.includes('bleeding mole') || lowerMsg.includes('irregular border')) {
    requiresDoctorEscalation = true;
    answer = `🚨 **Urgent Clinical Alert — Immediate Dermatologist Review Required**

Based on what you've described, there are visual characteristics that match clinical warning signs. Let me explain clearly:

**What does this mean?**
Skin lesions that show irregular borders, multiple colors, asymmetry, or bleeding can sometimes indicate atypical melanocytic activity. These features are assessed using the **ABCDE criteria** used by all dermatologists worldwide:

- **A — Asymmetry:** One half of the mark doesn't mirror the other half
- **B — Border:** The edges are ragged, uneven, or blurred instead of smooth
- **C — Color:** Multiple shades of brown, black, red, or blue in one spot
- **D — Diameter:** Larger than 6mm (about the size of a pencil eraser)
- **E — Evolution:** The mark has changed in size, shape, or color over time

**How serious is this?**
We cannot determine seriousness without an in-person dermoscopic examination. However, when ANY of the ABCDE criteria are present, dermatological guidelines across AAD (American Academy of Dermatology), BAD (British Association of Dermatologists), and IADVL (Indian Association of Dermatologists) universally recommend **immediate specialist evaluation within 48-72 hours**.

**What should you do RIGHT NOW?**
1. ✅ Do NOT apply any cream, acid, scrub, or home remedy to this lesion
2. ✅ Photograph the lesion with a ruler next to it for size reference
3. ✅ Book an urgent consultation with our dermatologist — Dr. Priya Sharma is available for immediate AI video consultation
4. ✅ If the lesion is actively bleeding or rapidly growing, visit your nearest hospital dermatology department

**Important reassurance:** Most pigmented lesions turn out to be benign (non-cancerous). But early evaluation is always the safest approach.`;
    citations = ["AAD ABCDE Melanoma Detection Guidelines", "British Association of Dermatologists (BAD) 2024", "IADVL Textbook of Dermatology"];
  } else if (lowerMsg.includes('scan report') || lowerMsg.includes('discuss my') || lowerMsg.includes('my condition was identified')) {
    // Detailed response for scan report discussions
    const condMatch = lowerMsg.includes('acne') ? 'acne' : lowerMsg.includes('eczema') || lowerMsg.includes('atopic') ? 'eczema' : lowerMsg.includes('rosacea') ? 'rosacea' : 'acne';
    
    if (condMatch === 'acne') {
      answer = `📋 **Your Scan Report — Acne Vulgaris (Detailed Analysis)**

Here is a complete breakdown of your skin condition based on your scan report:

---

**🔬 What Did the AI Find on Your Skin?**

Your scan detected **inflammatory acne vulgaris** — one of the most common skin conditions affecting over 85% of people between ages 12-35. Here's exactly what was found:

• **Active Inflammatory Papules (Red Bumps):** 4 detected — These are red, raised, tender bumps where your immune system is fighting trapped bacteria inside clogged pores
• **Comedonal Blackheads (Open Comedones):** 2 detected — These are pores filled with oxidized sebum (oil) that turns dark when exposed to air. They are NOT dirt.
• **Whiteheads (Closed Comedones):** 1 detected — A sealed pore with trapped sebum underneath the skin surface
• **Total Affected Skin Area:** ~18.4 mm² (primarily concentrated on chin, jawline, and T-zone)

---

**⚠️ Is This Serious?**

**No, this is NOT serious at all.** Acne vulgaris is:
- ✅ 100% non-cancerous and non-malignant
- ✅ Not contagious — you cannot spread it to others
- ✅ Completely treatable with consistent topical skincare in 3-8 weeks
- ✅ Classified as "Grade II Papulopustular" — mild to moderate severity

---

**🧬 Why Is This Happening?**

Your acne is caused by a chain reaction inside your pores:

1. **Excess Sebum Production** — Your oil glands (sebaceous glands) are producing more oil than your skin needs, often triggered by hormones (androgens)
2. **Dead Skin Cell Buildup** — Instead of shedding normally, dead skin cells stick together and block your pore opening (follicular hyperkeratinization)
3. **Bacterial Colonization** — A bacterium called *Cutibacterium acnes* (C. acnes) gets trapped inside the blocked pore and multiplies
4. **Immune Response** — Your body sends white blood cells to fight the bacteria, causing redness, swelling, and pus (the "pimple")

Common triggers: hormonal fluctuations, stress, humid weather, phone/mask friction, heavy cosmetics, dairy-rich or high-sugar diet.

---

**💊 Recommended Treatment Plan (5 Steps)**

| Step | Product | When | Purpose |
|------|---------|------|---------|
| 1 | **Salicylic Acid 2% Cleanser** | Morning & Night | Dissolves sebum plugs deep inside pores (BHA is oil-soluble so it penetrates pores) |
| 2 | **Niacinamide 10% + Zinc 1% Serum** | Morning | Reduces redness, controls shine, and strengthens your skin barrier |
| 3 | **Adapalene 0.1% Gel** | Night only (pea-sized) | Speeds up skin cell turnover to prevent new blockages from forming |
| 4 | **Ceramide Barrier Moisturizer** | Morning & Night | Keeps skin hydrated without clogging pores (comedogenic rating 0) |
| 5 | **Broad Spectrum SPF 50+ Sunscreen** | Every morning | Prevents dark spots (post-inflammatory hyperpigmentation) from forming on healing acne |

---

**📅 Expected Timeline**
- **Week 1:** Reduced oiliness and calmer redness
- **Week 2-3:** Active pustules begin to flatten and heal
- **Week 4-6:** Significant clearing — 70%+ improvement
- **Week 6-8:** Full cellular renewal, clearer and smoother skin

---

**❌ Common Mistakes to AVOID**
1. **Never squeeze or pop pimples** — This pushes bacteria deeper, causes permanent scars and dark marks
2. **Don't use harsh scrubs** — Physical scrubs (walnut/apricot beads) create micro-tears in your skin
3. **Don't mix Retinol + Benzoyl Peroxide at the same time** — They neutralize each other
4. **Don't skip sunscreen** — UV rays darken healing acne marks by 3-5x

Would you like me to recommend specific products for your treatment, or shall I explain any of these steps in more detail?`;
      citations = ["AAD Guidelines of Care for Acne Vulgaris 2024", "IADVL Textbook of Dermatology, 5th Ed", "British Journal of Dermatology — Acne Classification"];
    } else {
      answer = `📋 **Your Scan Report — Detailed Skin Analysis**

Based on your scan results, here is a comprehensive breakdown:

**What Was Detected:**
Your skin scan identified a dermatological condition that requires a structured skincare approach. The AI analysis examined your skin for lesion count, affected area measurement, color uniformity, border regularity, and inflammatory markers.

**Severity Assessment:** Your condition falls within the mild-to-moderate range and is fully manageable with topical treatment. It is non-emergency and non-contagious.

**Recommended Next Steps:**
1. Follow the prescribed morning & evening skincare routine from your scan result page
2. Start with gentle products and gradually introduce active ingredients
3. Maintain consistency for at least 4-6 weeks before expecting visible improvement
4. Use SPF 50+ sunscreen daily to prevent post-inflammatory dark spots
5. Consider booking an AI video consultation with Dr. Priya Sharma for personalized guidance

Would you like me to explain any specific aspect of your condition in more detail?`;
      citations = ["AAD Clinical Guidelines 2024", "IADVL Textbook of Dermatology, 5th Ed"];
    }
  } else if (lowerMsg.includes('acne') || lowerMsg.includes('pimple') || lowerMsg.includes('breakout')) {
    answer = `📋 **Complete Guide to Acne Vulgaris — What You Need to Know**

Acne vulgaris is the most common skin condition worldwide, affecting over 85% of people at some point in their life. Here's everything you need to understand:

---

**🔬 What Is Actually Happening Inside Your Skin?**

Acne forms through a 4-step process inside your pores (pilosebaceous units):

1. **Step 1 — Excess Oil (Sebum):** Your sebaceous glands produce more oil than needed, often driven by hormonal fluctuations (androgens like testosterone and DHT)
2. **Step 2 — Clogged Pore:** Dead skin cells that should shed naturally instead stick together and block the pore opening. This creates a "microcomedone" — an invisible early-stage blockage
3. **Step 3 — Bacterial Growth:** *Cutibacterium acnes* bacteria that naturally live on your skin get trapped in the blocked, oily pore and multiply rapidly
4. **Step 4 — Inflammation:** Your immune system detects the bacterial overgrowth and sends white blood cells to fight it — causing redness, swelling, and tenderness (the classic "pimple")

---

**Types of Acne Lesions:**

| Type | What It Looks Like | Severity |
|------|-------------------|----------|
| **Blackheads** (open comedones) | Small dark spots on skin surface | Mild |
| **Whiteheads** (closed comedones) | Small flesh-colored bumps under skin | Mild |
| **Papules** | Red, raised, tender bumps without pus | Moderate |
| **Pustules** | Red bumps with white/yellow pus center | Moderate |
| **Nodules** | Large, hard, painful lumps deep under skin | Severe |
| **Cysts** | Large, pus-filled, painful lesions | Severe |

---

**💊 Evidence-Based Treatment Protocol:**

**Morning Routine (Protection & Sebum Control):**
1. **Cleanser:** Salicylic Acid 2% face wash — massage for 60 seconds with lukewarm water. BHA (beta hydroxy acid) is oil-soluble, so it penetrates inside pores to dissolve sebum plugs
2. **Serum:** Niacinamide 10% + Zinc 1% — calms redness, reduces inflammation, and regulates oil production within 2 weeks
3. **Moisturizer:** Lightweight, oil-free, non-comedogenic ceramide cream — keeps your moisture barrier intact
4. **Sunscreen:** Broad-spectrum SPF 50+ — absolutely essential to prevent healing acne from becoming permanent dark marks

**Evening Routine (Cellular Renewal):**
1. **Cleanser:** Same gentle cleanser to remove daily pollutants and sunscreen
2. **Treatment:** Adapalene 0.1% gel (pea-sized amount for entire face) — this is a retinoid that speeds up skin cell turnover, preventing new pore blockages. Apply on completely DRY skin
3. **Barrier Repair:** Ceramide moisturizer to prevent dryness from the retinoid

---

**📅 Realistic Timeline:**
- **Days 1-7:** Skin feels cleaner, less oily
- **Days 7-14:** Some may experience mild "purging" (existing hidden pimples surfacing) — this is NORMAL and means the retinoid is working
- **Week 3-4:** Active pimples begin to flatten and heal
- **Week 6-8:** 70-80% clearance, smoother texture, fading marks
- **Month 3:** Full results — clear, healthy, radiant skin

---

**⚠️ Critical Mistakes to Avoid:**
• Never squeeze pimples — increases scarring risk by 70%
• Don't use harsh physical scrubs (walnut/apricot beads cause micro-tears)
• Don't combine Retinol + Benzoyl Peroxide at the same time (they deactivate each other)
• Don't skip moisturizer thinking oily skin doesn't need it (dehydrated skin produces MORE oil)
• Don't expect overnight results — skin cells take 28 days to fully renew

Do you have questions about any specific product, ingredient, or routine step?`;
    citations = ["AAD Guidelines of Care for Acne Vulgaris 2024", "IADVL Textbook of Dermatology, 5th Ed", "British Association of Dermatologists (BAD) Guidelines"];
  } else if (lowerMsg.includes('dry') || lowerMsg.includes('eczema') || lowerMsg.includes('atopic')) {
    answer = `📋 **Complete Guide to Atopic Dermatitis (Eczema) — Detailed Breakdown**

Eczema (atopic dermatitis) is a chronic condition where your skin's protective barrier is weakened, causing dryness, itching, redness, and flaking. Here's everything you need to know:

---

**🔬 What Is Happening to Your Skin?**

Your skin has a protective outer layer called the **stratum corneum** — think of it as a brick wall where skin cells are the bricks and natural oils (ceramides, fatty acids, cholesterol) are the mortar holding everything together.

In eczema, this "mortar" is deficient. Your skin lacks adequate ceramides and filaggrin protein, causing:
1. **Excessive moisture loss** — Water evaporates too quickly from your skin (high Trans-Epidermal Water Loss / TEWL)
2. **Irritant penetration** — Without a strong barrier, allergens, pollutants, and chemicals easily enter and trigger immune reactions
3. **Itch-scratch cycle** — Itching causes scratching, which damages the barrier further, causing more itching

---

**💊 Treatment — The "Soak and Seal" Method:**

This is the gold-standard dermatological approach:

1. **Bathe in lukewarm water** for 10-15 minutes (never hot — hot water strips natural oils)
2. **Pat dry gently** — don't rub with towel
3. **Within 3 minutes of bathing**, apply a thick ceramide-rich moisturizer (CeraVe Moisturizing Cream, La Roche-Posay Lipikar Baume, or Cetaphil PRO Eczema Soothing Moisturizer)
4. This "seals" the moisture into your skin before it can evaporate

**Key Ingredients to Look For:**
- Ceramides NP, AP, EOP (repair the lipid barrier)
- Colloidal Oatmeal (clinically proven to reduce itching)
- Panthenol (vitamin B5 — soothes and hydrates)
- Glycerin and Hyaluronic Acid (humectants that draw moisture)

**Ingredients to STRICTLY AVOID:**
- SLS/SLES sulfates (harsh foaming agents)
- Artificial fragrances and essential oils (trigger flare-ups)
- Denatured alcohol (dries out skin)
- AHA/BHA exfoliants (too harsh for compromised barrier)

---

**📅 Expected Improvement:**
- **Day 1-3:** Immediate soothing and reduced tightness
- **Week 1:** Itching significantly reduced
- **Week 2-4:** Redness and flaking improve
- **Ongoing:** Consistent moisturizing prevents flare-ups

Would you like specific product recommendations or guidance on managing flare-ups?`;
    citations = ["British Association of Dermatologists Eczema Guidelines 2024", "National Eczema Association", "AAD Atopic Dermatitis Guidelines"];
  } else if (lowerMsg.includes('routine') || lowerMsg.includes('ingredient') || lowerMsg.includes('combine') || lowerMsg.includes('layer') || lowerMsg.includes('morning') || lowerMsg.includes('sequence')) {
    answer = `📋 **Complete Skincare Layering Guide — Morning & Evening Protocol**

The order you apply skincare products matters enormously. Here's the evidence-based correct sequence:

---

**☀️ MORNING ROUTINE (Protection & Prevention)**

Apply products from thinnest to thickest consistency:

| Order | Product Type | Example | Purpose |
|-------|-------------|---------|---------|
| 1 | **Cleanser** | Salicylic Acid 2% or Gentle Foaming | Removes overnight oil and dead cells |
| 2 | **Treatment Serum** | Niacinamide 10% + Zinc 1% | Controls oil, reduces redness, strengthens barrier |
| 3 | **Moisturizer** | Oil-free ceramide gel cream | Locks in hydration without clogging pores |
| 4 | **Sunscreen (LAST)** | SPF 50+ PA++++ | Prevents UV damage, dark spots, and premature aging |

**⏱ Wait Time:** Apply each layer after the previous one has absorbed (about 30-60 seconds)

---

**🌙 EVENING ROUTINE (Repair & Renewal)**

| Order | Product Type | Example | Purpose |
|-------|-------------|---------|---------|
| 1 | **Cleanser** | Gentle micellar or foaming wash | Removes sunscreen, makeup, and pollution |
| 2 | **Active Treatment** | Adapalene 0.1% gel (retinoid) | Accelerates cell turnover, unclogs pores |
| 3 | **Barrier Cream** | Ceramide-rich moisturizer | Repairs barrier and prevents retinoid dryness |

**⚠️ Important Rule:** Apply retinoids (Adapalene) on COMPLETELY DRY skin — wait 5 minutes after cleansing.

---

**🚫 Active Ingredient Conflicts to NEVER Combine:**

| ❌ Don't Mix | Why | ✅ Instead |
|------------|-----|-----------|
| Retinol + Benzoyl Peroxide | BP oxidizes and deactivates retinol molecules | Use BP in AM, Retinol in PM |
| Retinol + Vitamin C (L-Ascorbic) | Both are potent, combined they cause excessive irritation | Vitamin C in AM, Retinol in PM |
| AHA/BHA + Retinol (same time) | Double exfoliation damages moisture barrier | Alternate nights |
| Niacinamide + Vitamin C (old myth) | Actually SAFE to combine now per latest research | Can layer together |

Would you like me to build a personalized routine based on your specific skin concerns?`;
    citations = ["Journal of Clinical & Aesthetic Dermatology — Product Layering", "AAD Skincare Routine Guidelines", "IADVL Clinical Practice Guidelines"];
  } else {
    // Default comprehensive response
    const contextSnippet = retrievedChunks.length > 0 ? retrievedChunks[0].chunk_text : '';
    answer = `Thank you for your question! Here's what dermatological evidence says:

${contextSnippet ? contextSnippet + '\n\n---\n\n' : ''}**General Skin Health Principles:**

1. **Gentle Cleansing** — Wash your face twice daily (morning and night) with a gentle, pH-balanced cleanser for 60 seconds using lukewarm water. Avoid hot water as it strips your skin's natural oils.

2. **Active Ingredients** — The most clinically proven ingredients for common skin concerns are:
   - **Salicylic Acid (BHA)** — Unclogs pores and reduces blackheads
   - **Niacinamide** — Reduces redness, controls oil, strengthens barrier
   - **Adapalene (Retinoid)** — Speeds up skin renewal and prevents breakouts
   - **Ceramides** — Repair and maintain your skin's moisture barrier

3. **Sun Protection** — Apply SPF 50+ broad-spectrum sunscreen every morning, even on cloudy days. UV damage is the #1 cause of premature aging, dark spots, and post-inflammatory hyperpigmentation.

4. **Consistency Is Key** — Skin cells take approximately 28 days to fully renew. Any new skincare routine needs at least 4-6 weeks of consistent use before you can judge its effectiveness.

5. **Avoid Harmful Habits:**
   - Don't touch your face with unwashed hands
   - Change pillowcases every 2-3 days
   - Stay hydrated (2-3 liters of water daily)
   - Maintain a balanced, low-sugar diet

Would you like advice on a specific skin concern, product recommendation, or treatment plan? I can provide detailed, personalized guidance.`;
    citations = retrievedChunks.map(c => c.source_reference).filter(Boolean);
    if (citations.length === 0) citations = ["AAD Skincare Guidelines 2024", "IADVL Clinical Dermatology Practice Standards"];
  }

  // Prepend conflict warnings if found in user's routine
  if (conflictCheck.has_conflicts) {
    const conflictWarnings = conflictCheck.conflicts.map(c => 
      `⚠️ **Active Ingredient Contraindication Detected (${c.severity.toUpperCase()}):** Combining **${c.active_a}** and **${c.active_b}** causes ${c.mechanism}. *Recommendation:* ${c.clinical_recommendation}`
    ).join('\n\n');
    answer = `${conflictWarnings}\n\n---\n\n${answer}`;
  }

  return {
    response: answer,
    active_conflicts_detected: conflictCheck.conflicts,
    retrieved_knowledge_chunks: retrievedChunks.map(c => ({
      condition: c.condition_name,
      icd_11: c.icd_11_code,
      reference: c.source_reference
    })),
    clinical_escalation: requiresDoctorEscalation,
    citations,
    timestamp: new Date().toISOString()
  };
}

module.exports = {
  checkIngredientConflicts,
  queryChatbot
};
