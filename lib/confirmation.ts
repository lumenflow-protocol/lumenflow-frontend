type Submission = { status: string; hash: string };
type Receipt = { status: string; failureCode?: string };

export async function confirmTransaction(
  submission: Submission,
  lookup: (hash: string) => Promise<Receipt>,
  timeoutMs = 60_000,
) {
  const { hash, status } = submission;
  if (status !== 'PENDING' && status !== 'DUPLICATE') {
    throw new Error(`Transaction submission returned ${status}. Check your wallet before retrying.`);
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  let expired = false;
  const confirmation = async () => {
    while (!expired) {
      const receipt = await lookup(hash).catch(() => null);
      if (receipt?.status === 'SUCCESS') return { hash };
      if (receipt?.status === 'FAILED') {
        throw new Error(`Transaction ${hash} failed on the ledger${receipt.failureCode ? ' (' + receipt.failureCode + ')' : ''}.`);
      }
      if (!expired) await new Promise(resolve => setTimeout(resolve, 1000));
    }
    throw new Error(`Confirmation expired for ${hash}.`);
  };
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        expired = true;
        reject(new Error(`Confirmation is still unknown. Check transaction ${hash} before submitting again.`));
      }, timeoutMs);
    });
    return await Promise.race([confirmation(), timeout]);
  } finally {
    clearTimeout(timer);
  }
}
