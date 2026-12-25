import type { ReactNode } from "react";
import { brand } from "./model";
import { Lines } from "./shared";

function Bar({
  w = "100%",
  h = 13,
  round = false,
}: {
  w?: number | string;
  h?: number;
  round?: boolean;
}) {
  return (
    <span
      className="bone"
      style={{ width: w, height: h, borderRadius: round ? 999 : undefined }}
    />
  );
}
function Row({ children }: { children: ReactNode }) {
  return <div className="boneRow">{children}</div>;
}
function PersonRow() {
  return (
    <Row>
      <Bar w={50} h={50} round />
      <div className="boneStack">
        <Bar w="62%" h={16} />
        <Bar w="40%" h={11} />
      </div>
      <Bar w="17%" />
    </Row>
  );
}
function Card({
  children,
  dark = false,
}: {
  children: ReactNode;
  dark?: boolean;
}) {
  return (
    <div className={"boneCard" + (dark ? " boneDark" : "")}>
      {dark && <Lines />}
      {children}
    </div>
  );
}
function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status" aria-label={label} className="skeletonGroup">
      <div aria-hidden="true">{children}</div>
    </div>
  );
}
export function Streets() {
  return (
    <div className="ghostStreets" aria-hidden="true">
      <svg
        viewBox="0 0 600 400"
        preserveAspectRatio="xMidYMid slice"
        width="100%"
        height="100%"
      >
        <path
          fill="#d1e7e4"
          d="M0 342Q100 296 203 330T420 322T620 310V400H0Z"
        />
        <g
          fill="none"
          stroke="#fafcf9"
          strokeWidth="4"
          transform="rotate(-18 300 200)"
        >
          {Array.from({ length: 16 }, (_, i) => (
            <path
              key={i}
              d={`M${i * 55 - 126} -140v615 M-80 ${i * 36 - 65}h770`}
              opacity={0.62}
            />
          ))}
        </g>
        <g fill="none" stroke="#f9fbf7" strokeWidth={11}>
          <path d="M-20 285Q120 237 180 255T390 222L628 129M134 -10L215 222Q235 281 224 410M-20 36Q118 160 254 130T636 42M384 -30L500 330" />
        </g>
      </svg>
    </div>
  );
}
export function MapSkeleton() {
  return (
    <div
      role="status"
      aria-label="Preparing nearby map"
      className="mapArea mapGhost"
    >
      <Streets />
      <div className="boneControls">
        <Bar w={41} h={126} />
      </div>
    </div>
  );
}
export function ExploreSkeleton() {
  return (
    <Group label="Finding nearby professionals">
      <div className="exploreHero boneDark">
        <Lines />
        <div className="boneStack">
          <Bar w="86%" h={36} />
          <Bar w="68%" h={15} />
        </div>
        <div className="boneSearch">
          <Bar w="100%" h={56} round />
        </div>
      </div>
      <div className="serviceRail">
        <div className="categories boneCats">
          {Array.from({ length: 11 }, (_, i) => (
            <div key={i}>
              <Bar w={34} h={34} />
              <Bar w="60%" h={10} />
            </div>
          ))}
        </div>
      </div>
      <div className="exploreTools">
        <Bar w={180} h={24} />
        <div className="viewmode">
          <Bar w={118} h={34} />
        </div>
        <div className="locationTools">
          <Bar w={145} />
          <Bar w={47} />
          <Bar w={105} />
          <Bar w={43} />
        </div>
      </div>
      <div className="nearby">
        <MapSkeleton />
        <div className="catalogue">
          <div className="compact">
            {[0, 1, 2].map((i) => (
              <Card key={i}>
                <PersonRow />
                <Bar w="44%" />
                <div className="boneRule" />
                <Row>
                  <div className="boneStack">
                    <Bar w="52%" h={16} />
                    <Bar w="35%" h={10} />
                  </div>
                  <Bar w={40} h={40} round />
                  <Bar w={78} h={40} round />
                </Row>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </Group>
  );
}
export function AppSkeleton() {
  return (
    <>
      <header aria-hidden="true">
        <div className="wrap">
          <div className="logo row">
            <span>✳</span>
            {brand.name}
          </div>
          <nav className="ghostNav">
            {[1, 2, 3, 4, 5].map((i) => (
              <Bar key={i} w={74} h={16} />
            ))}
          </nav>
          <Row>
            <Bar w={40} h={40} round />
            <Bar w={101} h={40} round />
          </Row>
        </div>
      </header>
      <main className="wrap" aria-busy="true">
        <div className="demo ghostDemo" aria-hidden="true">
          <Bar w={235} h={12} />
          <Bar w={155} h={14} />
        </div>
        <ExploreSkeleton />
      </main>
    </>
  );
}
export function ConversationSkeleton() {
  return (
    <Group label="Retrieving conversation">
      <div className="ghostBubbles">
        <Bar w="46%" h={53} />
        <Bar w="57%" h={64} />
        <Bar w="37%" h={48} />
      </div>
    </Group>
  );
}
function Ledger() {
  return (
    <Card>
      <Row>
        <Bar w="40%" h={20} />
        <Bar w="16%" h={30} />
      </Row>
      <div className="boneRule" />
      <PersonRow />
      <PersonRow />
      <PersonRow />
    </Card>
  );
}
export function ScreenSkeleton({ page }: { page: string }) {
  return (
    <Group label={"Preparing " + page}>
      <div className="hubHead">
        <div className="boneStack">
          <Bar w="60%" h={36} />
          <Bar w="80%" />
        </div>
        <Bar w="20%" h={40} round />
      </div>
      {page === "Messages" ? (
        <div className="conversation ghostChat">
          <Ledger />
          <div className="ghostThread">
            <PersonRow />
            <ConversationSkeleton />
            <Bar h={48} />
          </div>
        </div>
      ) : page === "Wallet" ? (
        <>
          <div className="balanceGrid">
            <Card dark>
              <Bar w="38%" />
              <Bar w="52%" h={44} />
              <Row>
                <Bar w="30%" h={44} round />
                <Bar w="30%" h={44} round />
              </Row>
            </Card>
            <div className="funds">
              {[1, 2, 3, 4].map((i) => (
                <div className="boneStack" key={i}>
                  <Bar w="75%" />
                  <Bar w="40%" h={23} />
                </div>
              ))}
            </div>
          </div>
          <div className="financeGrid">
            <Ledger />
            <Card>
              <Bar w="55%" h={22} />
              <Bar />
              <Bar w="70%" />
              <Bar h={38} />
            </Card>
          </div>
        </>
      ) : page === "Work" ? (
        <div className="workGrid">
          <div className="provider">
            <div className="cover">
              <Lines />
            </div>
            <div className="ghostProfile">
              <Bar w={94} h={94} round />
              <Bar w="55%" h={24} />
              <Bar w="70%" />
              <Bar />
              <Bar h={44} round />
            </div>
          </div>
          <div className="workContent">
            <Card>
              <Bar w="36%" h={22} />
              <Bar w="87%" />
              <Bar w="48%" h={40} round />
            </Card>
            <Ledger />
          </div>
        </div>
      ) : (
        <div className="desk">
          <div className="gigFeed">
            <Row>
              <Bar w="41%" h={42} />
              <Bar w="36%" h={42} />
            </Row>
            <Card>
              <Bar w="30%" />
              <Bar w="48%" h={24} />
              <Bar w="38%" />
              <div className="boneRule" />
              <PersonRow />
              <Bar h={108} />
              <Bar w="72%" />
              <Bar w="35%" />
            </Card>
          </div>
          <div className="rail">
            <Card dark>
              <Bar w={24} h={24} />
              <Bar w="44%" />
              <Bar w="55%" h={30} />
            </Card>
            <Ledger />
          </div>
        </div>
      )}
    </Group>
  );
}
export function FormSkeleton({
  kind,
}: {
  kind: "account" | "booking" | "profile";
}) {
  return (
    <div
      role="status"
      id="formTitle"
      aria-label={"Preparing " + kind}
      className={"formLayout ghostForm " + kind + "Layout"}
    >
      <div className="formBanner boneDark" aria-hidden="true">
        <Lines />
        {kind === "account" ? <Bar w={92} h={34} /> : <PersonRow />}
      </div>
      <div className="formBody" aria-hidden="true">
        <Bar w="55%" h={30} />
        <Bar w="88%" />
        {Array.from({ length: kind === "account" ? 2 : 4 }, (_, i) => (
          <div className="boneStack" key={i}>
            <Bar w="28%" />
            <Bar h={47} />
          </div>
        ))}
        <Bar h={48} round />
      </div>
    </div>
  );
}
