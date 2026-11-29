import { useEffect } from 'react';

import { useQuery } from '../db/client';
import { allLoans } from '../db/moneyRepos';
import { listDueParties } from '../db/repos';
import { upcomingAlerts } from '../domain/monthly';
import { formatINR } from '../domain/money';
import { useT } from '../i18n';
import { useToday } from './useToday';
import { replaceAlerts } from '../services/notifications';

const TITLES = { loan: 'alertLoan', pay: 'alertPay', collect: 'alertCollect' };

/** Keeps the phone's scheduled alerts in step with loans and due dates. */
export function useAlerts() {
  const { t } = useT();
  const today = useToday();
  const { data } = useQuery(async (db) => ({ ...(await allLoans(db)), parties: await listDueParties(db) }), [], null);
  const alerts = data
    ? upcomingAlerts({ ...data, today }).map((a) => ({
        on: a.on,
        title: t(TITLES[a.kind], { name: a.name }),
        body: t(a.late ? 'alertLate' : a.early ? 'alertTomorrow' : 'alertToday', { amount: formatINR(a.amount) }),
      }))
    : null;
  const signature = alerts ? JSON.stringify(alerts) : null;

  useEffect(() => {
    if (signature) replaceAlerts(JSON.parse(signature));
  }, [signature]);
}
