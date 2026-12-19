import React, { useState } from 'react';
import { Briefcase, Play, ShieldCheck, ShoppingBag, TrendingUp, Truck } from 'lucide-react';
import { useCommander } from '../../context/CommanderContext';
import { DataQualityBadge, DemoModeNotice } from '../common/StatusBadges';
import { Win95Window } from '../common/Win95Window';
import {
  PL_COMPLIANCE_STATUS_LABELS,
  PL_FULFILLMENT_STATUS_LABELS,
  PL_SUPPLIER_STATUS_LABELS,
  PL_TENDER_STATUS_LABELS,
} from '../../utils/labelsPl';

export const SuppliersView: React.FC = () => {
  const { suppliers, supplierOffers, executeCommand } = useCommander();
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PREFERRED' | 'ACTIVE' | 'UNDER_REVIEW'>('ALL');

  const filteredSuppliers = suppliers.filter((s) =>
    statusFilter === 'ALL' ? true : s.cooperationStatus === statusFilter
  );

  return (
    <div className="space-y-3">
      <DemoModeNotice contextLabel="DOSTAWCY — BAZA DOSTAWCÓW, OFERTY CENOWE I HISTORIA ZAKUPOWA" />

      <Win95Window
        title="REJESTR DOSTAWCÓW MILVITA"
        icon={<Truck className="w-4 h-4" />}
        headerRight={
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="win95-sunken px-2 py-0.5 text-[11px] text-[#202020]"
            >
              <option value="ALL">Wszyscy</option>
              <option value="PREFERRED">{PL_SUPPLIER_STATUS_LABELS.PREFERRED}</option>
              <option value="ACTIVE">{PL_SUPPLIER_STATUS_LABELS.ACTIVE}</option>
              <option value="UNDER_REVIEW">{PL_SUPPLIER_STATUS_LABELS.UNDER_REVIEW}</option>
            </select>
            <button
              onClick={() => executeCommand('Sprawdź aktualne ceny dostawców i oferty zakupowe.')}
              className="win95-btn-lime px-2.5 py-0.5 text-[11px]"
            >
              <Play className="w-3 h-3" />
              <span>Audyt cen</span>
            </button>
          </div>
        }
      >
        <div className="win95-sunken bg-white">
          <div className="md:hidden divide-y divide-[#EAEAEA]">
            {filteredSuppliers.map((s) => (
              <div key={`mob-sup-${s.id}`} className="p-2.5 space-y-1 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#202020]">{s.name}</span>
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      s.cooperationStatus === 'UNDER_REVIEW'
                        ? 'text-[#D99B20]'
                        : 'text-[#16803C]'
                    }`}
                  >
                    {PL_SUPPLIER_STATUS_LABELS[s.cooperationStatus]}
                  </span>
                </div>
                <div className="text-[11px] text-[#404040]">{s.category}</div>
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#525252] tabular-nums">
                  <span>OTIF: {s.onTimeRate.toFixed(1)}%</span>
                  <span>Audyt: {s.lastAuditDate}</span>
                </div>
                <div className="font-mono text-[10px] text-[#1B365D]">
                  Certyfikaty: {s.certs.join(', ')}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#EFEFEF] border-b border-[#B0B0B0] font-mono text-[11px] text-[#404040]">
                  <th className="py-2 px-2.5">Dostawca</th>
                  <th className="py-2 px-2.5">Kategoria</th>
                  <th className="py-2 px-2.5">Status współpracy</th>
                  <th className="py-2 px-2.5 text-right">Terminowość OTIF</th>
                  <th className="py-2 px-2.5">Certyfikaty</th>
                  <th className="py-2 px-2.5">Ostatni audyt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA]">
                {filteredSuppliers.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 px-2.5 font-bold text-[#202020]">{s.name}</td>
                    <td className="py-2 px-2.5 text-[#404040]">{s.category}</td>
                    <td className="py-2 px-2.5 font-mono text-[11px] font-bold">
                      <span
                        className={
                          s.cooperationStatus === 'UNDER_REVIEW'
                            ? 'text-[#D99B20]'
                            : 'text-[#16803C]'
                        }
                      >
                        {PL_SUPPLIER_STATUS_LABELS[s.cooperationStatus]}
                      </span>
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                      {s.onTimeRate.toFixed(1)}%
                    </td>
                    <td className="py-2 px-2.5 font-mono text-[11px]">{s.certs.join(', ')}</td>
                    <td className="py-2 px-2.5 font-mono tabular-nums">{s.lastAuditDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Win95Window>

      <Win95Window title="AKTUALNE OFERTY CENOWE I ZMIANY CEN">
        <div className="win95-sunken bg-white">
          <div className="md:hidden divide-y divide-[#EAEAEA]">
            {supplierOffers.map((o) => {
              const deltaPct =
                ((o.unitPricePln - o.previousPricePln) / o.previousPricePln) * 100;
              return (
                <div key={`mob-offer-${o.id}`} className="p-2.5 space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-mono text-[11px] font-bold text-[#1B365D]">
                      {o.componentSku}
                    </span>
                    <DataQualityBadge quality={o.qualityStatus} />
                  </div>
                  <div className="font-semibold text-[#202020]">{o.componentName}</div>
                  <div className="text-[11px] text-[#404040]">
                    {o.supplierName} · Dostawa: {o.leadTimeDays} dni
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums bg-[#F8F8F8] border border-[#E4E4E4] p-1.5 rounded-[2px]">
                    <span>Poprz.: {o.previousPricePln.toFixed(2)} PLN</span>
                    <span className="font-bold">Akt.: {o.unitPricePln.toFixed(2)} PLN</span>
                    <span
                      className={`font-bold ${
                        deltaPct > 0
                          ? 'text-[#C83B35]'
                          : deltaPct < 0
                          ? 'text-[#16803C]'
                          : 'text-[#525252]'
                      }`}
                    >
                      {deltaPct > 0 ? '+' : ''}
                      {deltaPct.toFixed(1)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#EFEFEF] border-b border-[#B0B0B0] font-mono text-[11px] text-[#404040]">
                  <th className="py-2 px-2.5">SKU</th>
                  <th className="py-2 px-2.5">Komponent</th>
                  <th className="py-2 px-2.5">Dostawca</th>
                  <th className="py-2 px-2.5 text-right">Cena poprz.</th>
                  <th className="py-2 px-2.5 text-right">Cena aktualna</th>
                  <th className="py-2 px-2.5 text-right">Zmiana</th>
                  <th className="py-2 px-2.5 text-right">Czas dostawy</th>
                  <th className="py-2 px-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA]">
                {supplierOffers.map((o) => {
                  const deltaPct =
                    ((o.unitPricePln - o.previousPricePln) / o.previousPricePln) * 100;
                  return (
                    <tr key={o.id}>
                      <td className="py-2 px-2.5 font-mono text-[11px]">{o.componentSku}</td>
                      <td className="py-2 px-2.5 font-medium">{o.componentName}</td>
                      <td className="py-2 px-2.5">{o.supplierName}</td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {o.previousPricePln.toFixed(2)} PLN
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono font-bold tabular-nums">
                        {o.unitPricePln.toFixed(2)} PLN
                      </td>
                      <td
                        className={`py-2 px-2.5 text-right font-mono font-bold tabular-nums ${
                          deltaPct > 0
                            ? 'text-[#C83B35]'
                            : deltaPct < 0
                            ? 'text-[#16803C]'
                            : 'text-[#525252]'
                        }`}
                      >
                        {deltaPct > 0 ? '+' : ''}
                        {deltaPct.toFixed(1)}%
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {o.leadTimeDays} dni
                      </td>
                      <td className="py-2 px-2.5">
                        <DataQualityBadge quality={o.qualityStatus} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Win95Window>
    </div>
  );
};

export const ComplianceView: React.FC = () => {
  const { complianceDocs, executeCommand } = useCommander();

  return (
    <div className="space-y-3">
      <DemoModeNotice contextLabel="ZGODNOŚĆ — REJESTR DOKUMENTACJI HACCP, ISO, AQAP I BRAKÓW" />

      <Win95Window
        title="REJESTR DOKUMENTACJI ZGODNOŚCI I CERTYFIKATÓW"
        icon={<ShieldCheck className="w-4 h-4" />}
        headerRight={
          <button
            onClick={() =>
              executeCommand('Sprawdź kompletność dokumentacji compliance i przygotuj raport.')
            }
            className="win95-btn-lime px-2.5 py-0.5 text-[11px]"
          >
            <Play className="w-3 h-3" />
            <span>Uruchom audyt zgodności</span>
          </button>
        }
      >
        <div className="win95-sunken bg-white">
          <div className="md:hidden divide-y divide-[#EAEAEA]">
            {complianceDocs.map((d) => (
              <div key={`mob-comp-${d.id}`} className="p-2.5 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-mono font-bold text-[#1B365D]">{d.code}</span>
                  <DataQualityBadge quality={d.dataQuality} />
                </div>
                <div className="font-semibold text-[#202020]">{d.title}</div>
                <div className="text-[11px] text-[#525252]">{d.note}</div>
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] pt-0.5">
                  <span>Norma: {d.standard} · {d.productScope}</span>
                  <span
                    className={`font-bold ${
                      d.status === 'VALID'
                        ? 'text-[#16803C]'
                        : d.status === 'EXPIRING_SOON'
                        ? 'text-[#D99B20]'
                        : 'text-[#C83B35]'
                    }`}
                  >
                    {PL_COMPLIANCE_STATUS_LABELS[d.status]} ({d.validUntil})
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#EFEFEF] border-b border-[#B0B0B0] font-mono text-[11px] text-[#404040]">
                  <th className="py-2 px-2.5">Kod</th>
                  <th className="py-2 px-2.5">Dokument</th>
                  <th className="py-2 px-2.5">Norma</th>
                  <th className="py-2 px-2.5">Zakres</th>
                  <th className="py-2 px-2.5">Ważność</th>
                  <th className="py-2 px-2.5">Status</th>
                  <th className="py-2 px-2.5">Jakość</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA]">
                {complianceDocs.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2 px-2.5 font-mono font-bold text-[#1B365D] whitespace-nowrap">
                      {d.code}
                    </td>
                    <td className="py-2 px-2.5">
                      <div className="font-semibold text-[#202020]">{d.title}</div>
                      <div className="text-[11px] text-[#525252]">{d.note}</div>
                    </td>
                    <td className="py-2 px-2.5 font-mono text-[11px] whitespace-nowrap">
                      {d.standard}
                    </td>
                    <td className="py-2 px-2.5 text-[#404040]">{d.productScope}</td>
                    <td className="py-2 px-2.5 font-mono tabular-nums whitespace-nowrap">
                      {d.validUntil}
                    </td>
                    <td className="py-2 px-2.5 font-mono text-[11px] font-bold whitespace-nowrap">
                      <span
                        className={
                          d.status === 'VALID'
                            ? 'text-[#16803C]'
                            : d.status === 'EXPIRING_SOON'
                            ? 'text-[#D99B20]'
                            : 'text-[#C83B35]'
                        }
                      >
                        {PL_COMPLIANCE_STATUS_LABELS[d.status]}
                      </span>
                    </td>
                    <td className="py-2 px-2.5">
                      <DataQualityBadge quality={d.dataQuality} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Win95Window>
    </div>
  );
};

export const MarketIntelView: React.FC = () => {
  const { marketInsights, executeCommand } = useCommander();

  return (
    <div className="space-y-3">
      <DemoModeNotice contextLabel="ANALIZA RYNKU — BENCHMARK KONKURENCJI I TRENDY RYNKOWE" />

      <Win95Window
        title="ANALIZA RYNKU I KONKURENCJI"
        icon={<TrendingUp className="w-4 h-4" />}
        headerRight={
          <button
            onClick={() =>
              executeCommand('Przeanalizuj pozycjonowanie cenowe konkurencji i nowe szanse rynkowe.')
            }
            className="win95-btn-lime px-2.5 py-0.5 text-[11px]"
          >
            <Play className="w-3 h-3" />
            <span>Analiza Agenta Rynku</span>
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {marketInsights.map((m) => (
            <article key={m.id} className="win95-raised p-3 bg-[#F6F6F6] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold text-[#1B365D]">
                  {m.region}
                </span>
                <DataQualityBadge quality={m.quality} />
              </div>
              <div className="text-sm font-bold text-[#202020]">{m.competitorOrSegment}</div>
              <div className="win95-sunken p-2 bg-white text-xs space-y-1">
                <div>
                  <span className="font-semibold">Produkt: </span>
                  {m.productName}
                </div>
                <div className="font-mono tabular-nums">
                  Cena szac.: {m.estimatedPricePln.toFixed(2)} PLN · {m.kcal} kcal
                </div>
              </div>
              <div className="text-xs text-[#303030]">
                <span className="font-bold">Trend: </span>
                {m.trend}
              </div>
              <div className="text-xs text-[#16803C] bg-[#F3FAF4] border border-[#16803C] p-2 rounded-[2px]">
                <span className="font-bold">Szansa MILVITA: </span>
                {m.opportunity}
              </div>
            </article>
          ))}
        </div>
      </Win95Window>
    </div>
  );
};

export const SalesView: React.FC = () => {
  const { salesRecords, executeCommand } = useCommander();

  const totalRev = salesRecords.reduce((acc, r) => acc + r.revenuePln, 0);
  const totalMargin = salesRecords.reduce((acc, r) => acc + r.grossMarginPln, 0);

  return (
    <div className="space-y-3">
      <DemoModeNotice contextLabel="SPRZEDAŻ — ZAMÓWIENIA SHOPIFY D2C ORAZ KANAŁ B2B (DEMO)" />

      <Win95Window
        title="SPRZEDAŻ SHOPIFY & B2B"
        icon={<ShoppingBag className="w-4 h-4" />}
        headerRight={
          <button
            onClick={() =>
              executeCommand('Znajdź produkty, które obniżają marżę i sprawdź sprzedaż Shopify.')
            }
            className="win95-btn-lime px-2.5 py-0.5 text-[11px]"
          >
            <Play className="w-3 h-3" />
            <span>Analiza Agenta Sprzedaży</span>
          </button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
          <div className="win95-sunken p-2.5 bg-white">
            <div className="text-[10px] font-mono text-[#525252]">PRZYCHÓD W MIGAWCE</div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#202020]">
              {totalRev.toFixed(2)} PLN
            </div>
          </div>
          <div className="win95-sunken p-2.5 bg-white">
            <div className="text-[10px] font-mono text-[#525252]">MARŻA BRUTTO ŁĄCZNA</div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#16803C]">
              {totalMargin.toFixed(2)} PLN
            </div>
          </div>
          <div className="win95-sunken p-2.5 bg-white">
            <div className="text-[10px] font-mono text-[#525252]">ZAMÓWIENIA (MIGAWKA)</div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#1B365D]">
              {salesRecords.length} rekordów
            </div>
          </div>
        </div>

        <div className="win95-sunken bg-white">
          <div className="md:hidden divide-y divide-[#EAEAEA]">
            {salesRecords.map((r) => (
              <div key={`mob-sale-${r.id}`} className="p-2.5 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#1B365D]">{r.orderNumber}</span>
                  <span className="font-mono text-[10px] text-[#525252]">
                    {r.date} · {r.channel}
                  </span>
                </div>
                <div className="font-semibold text-[#202020]">
                  {r.productName}{' '}
                  <span className="font-mono text-[10px] text-[#525252]">({r.sku})</span>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-[11px] tabular-nums bg-[#F8F8F8] border border-[#E4E4E4] p-1.5 rounded-[2px]">
                  <div>Ilość: {r.quantity}</div>
                  <div>{r.revenuePln.toFixed(2)} PLN</div>
                  <div className="text-[#16803C] font-bold">
                    +{r.grossMarginPln.toFixed(2)} PLN
                  </div>
                </div>
                <div className="font-mono text-[10px] font-bold text-[#404040]">
                  Status: {PL_FULFILLMENT_STATUS_LABELS[r.fulfillmentStatus]}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#EFEFEF] border-b border-[#B0B0B0] font-mono text-[11px] text-[#404040]">
                  <th className="py-2 px-2.5">Zamówienie</th>
                  <th className="py-2 px-2.5">Data</th>
                  <th className="py-2 px-2.5">Kanał</th>
                  <th className="py-2 px-2.5">SKU / Produkt</th>
                  <th className="py-2 px-2.5 text-right">Ilość</th>
                  <th className="py-2 px-2.5 text-right">Przychód</th>
                  <th className="py-2 px-2.5 text-right">Marża brutto</th>
                  <th className="py-2 px-2.5">Realizacja</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA]">
                {salesRecords.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 px-2.5 font-mono font-bold text-[#1B365D]">
                      {r.orderNumber}
                    </td>
                    <td className="py-2 px-2.5 font-mono tabular-nums">{r.date}</td>
                    <td className="py-2 px-2.5 font-mono text-[11px]">{r.channel}</td>
                    <td className="py-2 px-2.5">
                      <span className="font-mono text-[11px] text-[#525252]">{r.sku}</span> ·{' '}
                      <span className="font-semibold">{r.productName}</span>
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums">{r.quantity}</td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                      {r.revenuePln.toFixed(2)} PLN
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums text-[#16803C]">
                      {r.grossMarginPln.toFixed(2)} PLN
                    </td>
                    <td className="py-2 px-2.5 font-mono text-[11px] font-bold">
                      {PL_FULFILLMENT_STATUS_LABELS[r.fulfillmentStatus]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Win95Window>
    </div>
  );
};

export const ProcurementMonView: React.FC = () => {
  const { tenders, executeCommand, proposeApproval, setActiveModule } = useCommander();

  const handleQueueTenderApproval = (ref: string, title: string) => {
    proposeApproval({
      category: 'TENDER_SUBMISSION',
      title: `Wniosek o zgodę na złożenie oferty PZP: ${ref}`,
      targetRecord: `${ref} — ${title}`,
      proposedChange: 'Przekazanie kompletnej oferty przetargowej do podpisu kwalifikowanego Zarządu',
      currentValue: 'Projekt weryfikowany przez AGENTA PZP / MON',
      newValue: 'Gotowe do złożenia po weryfikacji braków formalnych',
      proposedByAgent: 'PZP_MON_AGENT',
      executionId: 'PZP-UI',
      rationale: 'Przekazanie wniosku przetargowego do obowiązkowej kontroli w Centrum Akceptacji.',
      sourceData: [`SWZ ${ref} (DEMO)`],
      consequences: 'Złożenie wiążącej oferty PZP po akceptacji Zarządu.',
    });
    setActiveModule('APPROVAL_CENTER');
  };

  return (
    <div className="space-y-3">
      <DemoModeNotice contextLabel="ZAMÓWIENIA MON — POSTĘPOWANIA PZP, SWZ I ZGODNOŚĆ Z NORMAMI" />

      <Win95Window
        title="POSTĘPOWANIA PRZETARGOWE MON / PZP"
        icon={<Briefcase className="w-4 h-4" />}
        headerRight={
          <button
            onClick={() =>
              executeCommand('Przygotuj analizę zgodności produktu z wymaganiami MON.')
            }
            className="win95-btn-lime px-2.5 py-0.5 text-[11px]"
          >
            <Play className="w-3 h-3" />
            <span>Audyt PZP / MON</span>
          </button>
        }
      >
        <div className="space-y-3">
          {tenders.map((t) => (
            <article key={t.id} className="win95-raised p-3 bg-[#F6F6F6] space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono text-[#1B365D] font-bold">
                    {t.referenceNumber} · {t.authority}
                  </div>
                  <h3 className="text-sm font-bold text-[#202020] mt-0.5">{t.title}</h3>
                </div>
                <span
                  className={`px-2 py-0.5 text-[10px] font-mono font-bold border rounded-[2px] ${
                    t.readinessStatus === 'READY_FOR_APPROVAL'
                      ? 'bg-[#E6F4EA] text-[#16803C] border-[#16803C]'
                      : t.readinessStatus === 'GAPS_FOUND'
                      ? 'bg-[#FBEAEA] text-[#C83B35] border-[#C83B35]'
                      : 'bg-[#FDF5E6] text-[#946300] border-[#D99B20]'
                  }`}
                >
                  {PL_TENDER_STATUS_LABELS[t.readinessStatus]}
                </span>
              </div>

              <div className="win95-sunken p-2.5 bg-white grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
                <div>
                  <span className="text-[#525252]">Termin: </span>
                  <span className="font-bold">{t.deadline}</span>
                </div>
                <div>
                  <span className="text-[#525252]">Wartość: </span>
                  <span className="font-bold">
                    {t.estimatedValuePln.toLocaleString('pl-PL')} PLN
                  </span>
                </div>
                <div>
                  <span className="text-[#525252]">Norma: </span>
                  <span className="font-bold">{t.requiredStandard}</span>
                </div>
                <div>
                  <span className="text-[#525252]">SWZ: </span>
                  <span className="font-bold">{t.swzCompleteness}%</span>
                </div>
              </div>

              <div className="text-xs space-y-1">
                <div className="font-bold text-[#404040]">Zidentyfikowane luki / wymagania:</div>
                <ul className="list-disc pl-4 text-[#202020] space-y-0.5">
                  {t.gaps.map((g, i) => (
                    <li key={i}>{g}</li>
                  ))}
                </ul>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => handleQueueTenderApproval(t.referenceNumber, t.title)}
                  className="win95-btn-primary px-3 py-1 text-xs"
                >
                  Przekaż do Centrum Akceptacji
                </button>
              </div>
            </article>
          ))}
        </div>
      </Win95Window>
    </div>
  );
};
