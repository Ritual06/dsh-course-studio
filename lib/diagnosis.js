// 智能错因分类、严重程度分级（是否需要补测）、初步确定性启发式反推与学习诊断规范化。
// 原则：保持客观题确定性判分；仅凭最终答案无法确定原因时只给「推测」与追问建议，绝不武断下结论；
// 按错因严重程度区分补测策略：单次计算/打字误触/笔误可免补测，概念或公式未掌握则安排针对性补测。

export const ERROR_CAUSES = Object.freeze([
  {
    id: 'concept_gap',
    label: '基础概念未掌握',
    severity: 'severe',
    needsRemedial: true,
    remediation: '用通俗语言重新解释核心概念，提供正反例建立直观边界，并出一道针对性补测题确认学会。',
  },
  {
    id: 'prerequisite_missing',
    label: '前置知识缺失',
    severity: 'severe',
    needsRemedial: true,
    remediation: '先用短算例回补必要的前置知识，回到原题衔接，并安排对应补测题检验掌握。',
  },
  {
    id: 'concept_confusion',
    label: '相似概念混淆',
    severity: 'severe',
    needsRemedial: true,
    remediation: '用对比表或对照例题并排列出易混概念的定义、公式与适用场景，再出辨析补测题确保不再混淆。',
  },
  {
    id: 'wrong_formula_choice',
    label: '公式选择错误',
    severity: 'severe',
    needsRemedial: true,
    remediation: '梳理题干特征与适用公式的对应条件，说明为何不能选用错误公式，并出同类变式题补测。',
  },
  {
    id: 'wrong_formula_usage',
    label: '公式使用错误',
    severity: 'severe',
    needsRemedial: true,
    remediation: '逐个说明公式中每个变量的含义、适用条件与代入位置，并出一道新参数代入补测题确认掌握。',
  },
  {
    id: 'derivation_error',
    label: '推导过程错误',
    severity: 'severe',
    needsRemedial: true,
    remediation: '定位首次出错的推导步骤，补写该步变换依据并安排一道同类推导补测题检验。',
  },
  {
    id: 'calculation_error',
    label: '计算错误',
    severity: 'minor',
    needsRemedial: false,
    remediation: '保留正确思路与公式，仅标出具体算术或化简失误的那一步；单次粗心不视为概念薄弱，可不安排额外补测。',
  },
  {
    id: 'unit_conversion_error',
    label: '单位换算错误',
    severity: 'minor',
    needsRemedial: false,
    remediation: '标出已知量与目标量的单位及换算倍率，提醒带单位代入校验；单次笔误可不额外安排补测。',
  },
  {
    id: 'missed_condition',
    label: '审题遗漏条件',
    severity: 'moderate',
    needsRemedial: false,
    remediation: '在题干中高亮被忽略的约束条件或前提假设，说明它如何改变结果；如系概念边界不清则安排补测。',
  },
  {
    id: 'misread_question',
    label: '对题意理解错误',
    severity: 'moderate',
    needsRemedial: false,
    remediation: '重述题目实际所问的目标量，对比学员理解的目标与题意差异；若概念本身已掌握可免补测。',
  },
  {
    id: 'strategy_error',
    label: '解题思路错误',
    severity: 'severe',
    needsRemedial: true,
    remediation: '先指出当前思路卡住的根本原因，再分步示范正确拆解路径，并出变式题补测确认思路跑通。',
  },
  {
    id: 'typo_or_input_error',
    label: '书写或输入错误',
    severity: 'minor',
    needsRemedial: false,
    remediation: '确认属于打字误触或笔误，不将其误判为知识薄弱，无需安排补测。',
  },
  {
    id: 'insufficient_evidence',
    label: '证据不足，暂时无法判断',
    severity: 'moderate',
    needsRemedial: false,
    remediation: '提出一个简短追问确认真实卡点：若是笔误/算错可免补测，若是概念或公式不会则补测巩固。',
  },
]);

export const ERROR_CAUSE_MAP = Object.freeze(Object.fromEntries(ERROR_CAUSES.map((c) => [c.id, c])));
export const ERROR_CAUSE_IDS = Object.freeze(ERROR_CAUSES.map((c) => c.id));
export const ERROR_SEVERITIES = Object.freeze(['minor', 'moderate', 'severe']);

export function causeInfo(id) {
  return ERROR_CAUSE_MAP[id] || ERROR_CAUSE_MAP.insufficient_evidence;
}

/**
 * 按错因类型与是否反复出错决定严重程度与是否需要安排补测。
 * - minor（计算错误、打字误触、笔误、单次单位换算错）：首次免补测；反复出错时升级建议补测。
 * - moderate（审题遗漏、题意误读、证据不足）：视情况按需巩固，反复出错时建议补测。
 * - severe（概念未掌握、概念混淆、前置缺失、公式选错/用错、推导/思路错误）：需要针对性补测。
 */
export function evaluateRemedialNeed(causeId, { repeated = false, wrongCount = 1 } = {}) {
  const info = causeInfo(causeId);
  const isRepeated = Boolean(repeated || wrongCount >= 2);
  if (info.severity === 'severe') {
    return {
      severity: 'severe',
      severityLabel: '核心薄弱 · 需补测',
      needsRemedial: true,
    };
  }
  if (info.severity === 'minor') {
    if (isRepeated) {
      return {
        severity: 'moderate',
        severityLabel: '反复失误 · 建议补测',
        needsRemedial: true,
      };
    }
    return {
      severity: 'minor',
      severityLabel: '轻微失误 · 免补测',
      needsRemedial: false,
    };
  }
  return {
    severity: 'moderate',
    severityLabel: isRepeated ? '反复出错 · 需补测' : '审题/待确认 · 按需补测',
    needsRemedial: isRepeated,
  };
}

function approxEqual(a, b, rel = 0.015, abs = 1e-4) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return Math.abs(a - b) <= Math.max(abs, Math.abs(b) * rel);
}

/**
 * 基于题面、用户答案、正确答案与历史作答，对错题给出非武断的初步错因候选、严重程度与追问建议。
 * 注意：仅凭最终答案生成的判断一律标记 certainty='hypothesis'，由导师结合过程确认。
 */
export function inferPreliminaryDiagnosis(question, normalizedAnswer, historyEntry = null) {
  const prompt = String(question?.prompt || '');
  const correct = question?.answer;
  const wrongCount = (historyEntry?.wrongCount || 0) + 1;
  const repeated = wrongCount >= 2;

  const pack = (cause, extra) => {
    const info = causeInfo(cause);
    const rem = evaluateRemedialNeed(cause, { repeated, wrongCount });
    return {
      cause,
      causeLabel: info.label,
      severity: rem.severity,
      severityLabel: rem.severityLabel,
      needsRemedial: rem.needsRemedial,
      remediation: info.remediation,
      ...extra,
    };
  };

  if (normalizedAnswer === '__UNKNOWN__') {
    return pack('concept_gap', {
      certainty: 'confirmed',
      confidence: 'high',
      evidence: '学员明确表示本题不会，属于核心概念或方法尚未掌握，建议重点讲透并安排针对性补测。',
      followUpQuestion: '这道题是卡在哪个概念定义、公式选择，还是不知道从哪里入手？',
    });
  }

  if (question?.type === 'number' && typeof normalizedAnswer === 'number' && typeof correct === 'number') {
    // 1. 互补量混淆（如 CPU 利用率 80% vs 空闲率 20%，或概率 p vs 1-p）
    if (correct > 0 && correct < 100 && normalizedAnswer > 0 && normalizedAnswer < 100 && approxEqual(normalizedAnswer + correct, 100, 0.01, 0.05)) {
      return pack('concept_confusion', {
        certainty: 'hypothesis',
        confidence: repeated ? 'high' : 'medium',
        evidence: `你的答案 ${normalizedAnswer} 与正确答案 ${correct} 之和恰好为 100，可能把互补量混淆了（例如将空闲率/失败率误当作利用率/成功率）。`,
        followUpQuestion: '你是用 100% 减去了某个比例，还是直接把另一项指标当成了最终结果？',
      });
    }
    if (correct > 0 && correct < 1 && normalizedAnswer > 0 && normalizedAnswer < 1 && approxEqual(normalizedAnswer + correct, 1, 0.01, 0.002)) {
      return pack('concept_confusion', {
        certainty: 'hypothesis',
        confidence: repeated ? 'high' : 'medium',
        evidence: `你的答案 ${normalizedAnswer} 与正确答案 ${correct} 之和恰好为 1，可能求成了互补事件或互补比例。`,
        followUpQuestion: '请确认你计算的量与题目要求的指标是不是互为补集？',
      });
    }
    // 2. 单位或数量级换算错误（10/100/1000/60/1024 倍）
    if (correct !== 0 && normalizedAnswer !== 0) {
      const ratio = Math.abs(normalizedAnswer / correct);
      const scaleHints = [
        [100, '百分数与小数换算（差 100 倍）'],
        [0.01, '百分数与小数换算（差 100 倍）'],
        [1000, '单位数量级换算（如 ms/s、KB/MB，差 1000 倍）'],
        [0.001, '单位数量级换算（如 ms/s、KB/MB，差 1000 倍）'],
        [10, '小数点位置或十倍换算偏差（差 10 倍）'],
        [0.1, '小数点位置或十倍换算偏差（差 10 倍）'],
        [60, '时间单位换算（秒与分钟，差 60 倍）'],
        [1 / 60, '时间单位换算（秒与分钟，差 60 倍）'],
        [1024, '二进制存储单位换算（差 1024 倍）'],
        [1 / 1024, '二进制存储单位换算（差 1024 倍）'],
      ];
      for (const [factor, hint] of scaleHints) {
        if (approxEqual(ratio, factor, 0.01, 1e-4)) {
          return pack('unit_conversion_error', {
            certainty: 'hypothesis',
            confidence: 'medium',
            evidence: `答案 ${normalizedAnswer} 与正确答案 ${correct} 存在 ${hint} 的倍数关系。`,
            followUpQuestion: '你的公式方向可能没错，检查一下题目要求的最终单位或是否需要写成百分数？',
          });
        }
      }
    }
    // 3. 正负号颠倒
    if (correct !== 0 && approxEqual(normalizedAnswer, -correct, 0.01, 1e-4)) {
      return pack('calculation_error', {
        certainty: 'hypothesis',
        confidence: 'medium',
        evidence: `答案 ${normalizedAnswer} 与正确答案 ${correct} 数值一致但符号相反，可能是减数/被减数顺序或正负号处理出错。`,
        followUpQuestion: '检查一下你相减的顺序或正方向约定是否写反了？',
      });
    }
    // 4. 非常接近（可能是四舍五入或最后一步算术误差）
    if (correct !== 0 && Math.abs(normalizedAnswer - correct) / Math.abs(correct) <= 0.06) {
      return pack('calculation_error', {
        certainty: 'hypothesis',
        confidence: 'low',
        evidence: `答案 ${normalizedAnswer} 与正确答案 ${correct} 非常接近（偏差在 6% 以内），更可能是最后一步算术或舍入误差，而非核心概念未掌握。`,
        followUpQuestion: '你用的是哪一步代入式子？发一下中间算式我们可以一眼定位是哪步算偏的。',
      });
    }
  }

  if (question?.type === 'multiple' && Array.isArray(normalizedAnswer) && Array.isArray(correct)) {
    const missed = correct.filter((x) => !normalizedAnswer.includes(x));
    const extra = normalizedAnswer.filter((x) => !correct.includes(x));
    if (missed.length > 0 && extra.length === 0) {
      return pack('missed_condition', {
        certainty: 'hypothesis',
        confidence: repeated ? 'medium' : 'low',
        evidence: `已选选项全部正确，但漏选了 ${missed.join('、')}，可能是忽略了部分适用条件或边界情形。`,
        followUpQuestion: `为什么你没有勾选选项 ${missed.join('、')}？是觉得哪条前提不成立？`,
      });
    }
    if (extra.length > 0 && missed.length === 0) {
      return pack('concept_confusion', {
        certainty: 'hypothesis',
        confidence: repeated ? 'medium' : 'low',
        evidence: `包含了全部正确项，但多选了干扰项 ${extra.join('、')}，可能对相似概念的边界有混淆。`,
        followUpQuestion: `选项 ${extra.join('、')} 让你觉得成立的理由是什么？`,
      });
    }
  }

  // 仅凭单选字母或相差较大的数字无法武断归因 -> 明确标为证据不足
  return pack('insufficient_evidence', {
    certainty: 'hypothesis',
    confidence: repeated ? 'medium' : 'low',
    evidence: repeated
      ? `该题已累计答错 ${wrongCount} 次，说明相关知识点可能存在持续薄弱点，但仅看最终答案还需结合你的思路确认具体错因。`
      : '仅凭最终答案无法唯一确定是概念理解、审题还是计算失误，需结合你的思路进一步确认。',
    followUpQuestion: /计算|求|多少|时刻/.test(prompt)
      ? '能告诉我你是按哪个公式或思路算出这个结果的吗？'
      : '你是怎么排除其它选项、选中这个答案的？',
  });
}

export function normalizeDiagnosisRecord(raw, now = new Date().toISOString()) {
  if (!raw || typeof raw !== 'object') return null;
  const questionId = String(raw.questionId || '').trim();
  if (!questionId) return null;
  const cause = ERROR_CAUSE_IDS.includes(raw.cause) ? raw.cause : 'insufficient_evidence';
  const info = causeInfo(cause);
  const confidence = ['low', 'medium', 'high'].includes(raw.confidence) ? raw.confidence : 'low';
  const certainty = raw.certainty === 'confirmed' ? 'confirmed' : 'hypothesis';
  const severity = ERROR_SEVERITIES.includes(raw.severity) ? raw.severity : info.severity;
  const needsRemedial = typeof raw.needsRemedial === 'boolean' ? raw.needsRemedial : info.needsRemedial;
  const knowledgePoints = Array.isArray(raw.knowledgePoints)
    ? [...new Set(raw.knowledgePoints.map((k) => String(k || '').trim().slice(0, 64)).filter(Boolean))].slice(0, 8)
    : [];
  const reviewHistory = Array.isArray(raw.reviewHistory)
    ? raw.reviewHistory.filter((r) => r && typeof r === 'object').map((r) => ({
      at: String(r.at || now),
      correct: r.correct === true,
      note: String(r.note || '').trim().slice(0, 300),
    })).slice(-20)
    : [];
  return {
    questionId,
    chapterId: raw.chapterId ? String(raw.chapterId).trim() : null,
    knowledgePoints,
    userAnswer: raw.userAnswer ?? null,
    correctAnswer: raw.correctAnswer ?? null,
    cause,
    causeLabel: info.label,
    severity,
    needsRemedial,
    evidence: String(raw.evidence || '').trim().slice(0, 800),
    confidence,
    certainty,
    userConfirmed: raw.userConfirmed === true,
    remediation: String(raw.remediation || info.remediation).trim().slice(0, 800),
    reviewHistory,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
  };
}
