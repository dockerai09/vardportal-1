import { useState } from 'react';
import { Link } from 'react-router-dom';

/* Symtomguiden, modelled on NHS 111 online: a short yes/no tree per symptom
 * that always asks the red-flag questions first and ends in one of four
 * dispositions. It is guidance and triage, never diagnosis – exactly the
 * boundary 111 online draws. Public page: triage must work before login. */

type Level = 'emergency' | 'urgent' | 'gp' | 'selfcare';

interface TriageResult {
  level: Level;
  title: string;
  advice: string;
}

interface TriageNode {
  q: string;
  help?: string;
  yes: TriageNode | TriageResult;
  no: TriageNode | TriageResult;
}

const isResult = (n: TriageNode | TriageResult): n is TriageResult => 'level' in n;

const RING_112: TriageResult = {
  level: 'emergency',
  title: 'Ring 112 nu',
  advice: 'Dina svar tyder på ett tillstånd som kan vara livshotande. Ring 112 direkt. Åk inte själv till akuten.',
};
const RING_1177: TriageResult = {
  level: 'urgent',
  title: 'Ring 1177 för rådgivning',
  advice: 'Dina besvär bör bedömas av en sjuksköterska idag. Ring 1177 – sjukvårdsrådgivningen har öppet dygnet runt och hjälper dig till rätt vårdnivå.',
};
const TILL_VC: TriageResult = {
  level: 'gp',
  title: 'Boka tid på din vårdcentral',
  advice: 'Dina besvär bör undersökas, men det är inte bråttom. Boka en tid på din vårdcentral inom de närmaste dagarna – det kan du göra direkt i e-tjänsterna.',
};
const EGENVARD: TriageResult = {
  level: 'selfcare',
  title: 'Egenvård räcker oftast',
  advice: 'Dina svar tyder på besvär som brukar gå över av sig själva. Vila, drick vätska och ta receptfri värk- eller febernedsättande medicin vid behov. Sök vård om du blir sämre eller inte förbättras inom en vecka.',
};

interface SymptomArea {
  id: string;
  label: string;
  icon: string;
  tree: TriageNode;
}

const AREAS: SymptomArea[] = [
  {
    id: 'brostsmarta',
    label: 'Bröstsmärta',
    icon: '❤️',
    tree: {
      q: 'Har du just nu en tryckande eller krampande smärta mitt i bröstet som varat mer än 15 minuter?',
      yes: RING_112,
      no: {
        q: 'Kommer smärtan vid ansträngning och strålar ut i arm, hals eller käke?',
        yes: RING_1177,
        no: {
          q: 'Gör det ont när du trycker på bröstkorgen eller vid djupa andetag?',
          help: 'Smärta som går att trycka fram kommer oftast från muskler och leder.',
          yes: TILL_VC,
          no: RING_1177,
        },
      },
    },
  },
  {
    id: 'feber',
    label: 'Feber',
    icon: '🌡️',
    tree: {
      q: 'Är personen svår att väcka, förvirrad, eller har utslag som inte bleknar när du trycker med ett glas?',
      yes: RING_112,
      no: {
        q: 'Har febern varat mer än fyra dygn, eller kommit tillbaka efter ett par feberfria dagar?',
        yes: TILL_VC,
        no: {
          q: 'Klarar du att dricka och kissar som vanligt?',
          yes: EGENVARD,
          no: RING_1177,
        },
      },
    },
  },
  {
    id: 'huvudvark',
    label: 'Huvudvärk',
    icon: '🤕',
    tree: {
      q: 'Kom huvudvärken plötsligt som en blixt, eller tillsammans med förlamning, talsvårigheter eller nackstelhet och feber?',
      yes: RING_112,
      no: {
        q: 'Har du slagit i huvudet under de senaste dygnen?',
        yes: RING_1177,
        no: {
          q: 'Har du haft återkommande huvudvärk i mer än två veckor?',
          yes: TILL_VC,
          no: EGENVARD,
        },
      },
    },
  },
  {
    id: 'magont',
    label: 'Ont i magen',
    icon: '🫃',
    tree: {
      q: 'Är smärtan mycket svår, med hård öm mage, blodiga kräkningar eller svart avföring?',
      yes: RING_112,
      no: {
        q: 'Har du feber tillsammans med smärta nertill till höger i buken?',
        yes: RING_1177,
        no: {
          q: 'Har besvären varat mer än två veckor eller kommer de tillbaka gång på gång?',
          yes: TILL_VC,
          no: EGENVARD,
        },
      },
    },
  },
  {
    id: 'luftvagar',
    label: 'Hosta och halsont',
    icon: '😮‍💨',
    tree: {
      q: 'Har du så svårt att andas att du inte orkar prata hela meningar?',
      yes: RING_112,
      no: {
        q: 'Har du hostat i mer än tre veckor, eller hostar du blod?',
        yes: TILL_VC,
        no: {
          q: 'Har du mycket svårt att svälja, eller halsont med hög feber utan snuva och hosta?',
          help: 'Halsfluss ger ofta halsont och feber utan förkylningssymtom.',
          yes: RING_1177,
          no: EGENVARD,
        },
      },
    },
  },
  {
    id: 'urinvagar',
    label: 'Urinvägsbesvär',
    icon: '💧',
    tree: {
      q: 'Har du feber, frossa eller smärta i ryggen/sidan tillsammans med sveda?',
      yes: RING_1177,
      no: {
        q: 'Är du man, gravid, eller har besvären kommit tillbaka kort efter en behandlad infektion?',
        yes: TILL_VC,
        no: {
          q: 'Har du bara sveda och täta trängningar sedan mindre än tre dagar?',
          yes: EGENVARD,
          no: TILL_VC,
        },
      },
    },
  },
];

function ResultCard({ result, onRestart }: { result: TriageResult; onRestart: () => void }) {
  return (
    <div className={`triage-result triage-result--${result.level}`}>
      <h2>{result.title}</h2>
      <p style={{ margin: 0 }}>{result.advice}</p>
      <div className="row" style={{ marginTop: 14 }}>
        {result.level === 'gp' && (
          <Link className="btn btn--primary btn--sm" to="/e-tjanster/bokade-tider">
            Boka tid
          </Link>
        )}
        {result.level === 'selfcare' && (
          <Link className="btn btn--primary btn--sm" to="/kategori/sjukdomar-besvar">
            Läs egenvårdsråd
          </Link>
        )}
        {result.level === 'urgent' && (
          <a className="btn btn--primary btn--sm" href="tel:1177">
            Ring 1177
          </a>
        )}
        {result.level === 'emergency' && (
          <a className="btn btn--primary btn--sm" href="tel:112">
            Ring 112
          </a>
        )}
        <button className="btn btn--quiet btn--sm" type="button" onClick={onRestart}>
          Börja om
        </button>
      </div>
    </div>
  );
}

export default function SymptomGuide() {
  const [area, setArea] = useState<SymptomArea | null>(null);
  const [node, setNode] = useState<TriageNode | TriageResult | null>(null);
  const [path, setPath] = useState<string[]>([]);

  const start = (a: SymptomArea) => {
    setArea(a);
    setNode(a.tree);
    setPath([]);
  };
  const restart = () => {
    setArea(null);
    setNode(null);
    setPath([]);
  };
  const answer = (current: TriageNode, yes: boolean) => {
    setPath((p) => [...p, `${current.q} — ${yes ? 'Ja' : 'Nej'}`]);
    setNode(yes ? current.yes : current.no);
  };

  return (
    <div className="page">
      <div className="wrap">
        <h1 className="jtitle">Symtomguiden</h1>
        <p className="jlead" style={{ maxWidth: 640 }}>
          Svara på några korta frågor om dina besvär så får du råd om rätt vårdnivå: egenvård,
          vårdcentral, 1177 eller 112. Guiden ställer alltid de allvarligaste frågorna först och
          ersätter inte en medicinsk bedömning.
        </p>

        {!area && (
          <>
            <h2>Vad har du för besvär?</h2>
            <div className="triage-grid">
              {AREAS.map((a) => (
                <button key={a.id} type="button" className="card card--link" style={{ cursor: 'pointer', font: 'inherit', textAlign: 'left' }} onClick={() => start(a)}>
                  <div style={{ fontSize: '1.6rem', lineHeight: 1, marginBottom: 8 }} aria-hidden="true">
                    {a.icon}
                  </div>
                  <h3 style={{ margin: 0 }}>{a.label}</h3>
                </button>
              ))}
            </div>
            <div className="notice notice--warn" style={{ maxWidth: 620, marginTop: 18 }}>
              <strong>Vid livshotande tillstånd – ring 112 direkt</strong>
              <p style={{ margin: '6px 0 0' }}>
                T.ex. medvetslöshet, svåra andningsbesvär, tecken på stroke eller stora blödningar.
              </p>
            </div>
          </>
        )}

        {area && node && !isResult(node) && (
          <div className="triage-q">
            <p className="card__kicker">{area.label}</p>
            <h2>{node.q}</h2>
            {node.help && <p style={{ color: 'var(--c-ink-2)' }}>{node.help}</p>}
            <div className="triage-answers">
              <button className="btn btn--primary" type="button" onClick={() => answer(node, true)}>
                Ja
              </button>
              <button className="btn btn--ghost" type="button" onClick={() => answer(node, false)}>
                Nej
              </button>
              <button className="btn btn--quiet" type="button" onClick={restart}>
                Börja om
              </button>
            </div>
          </div>
        )}

        {area && node && isResult(node) && (
          <>
            <p className="card__kicker">{area.label}</p>
            <ResultCard result={node} onRestart={restart} />
            {path.length > 0 && (
              <p className="triage-path">Dina svar: {path.join(' · ')}</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
