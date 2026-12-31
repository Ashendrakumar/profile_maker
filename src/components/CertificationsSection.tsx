import React from "react";
import { usePortfolio } from "@src/context/PortfolioContext";
import AppCard from "./common/AppCard";

type CertificationItem = {
  name?: string;
  issuer?: string;
  issueDate?: string;
  expiryDate?: string;
  credentialId?: string;
  credentialUrl?: string;
  description?: string;
};

type CertificationData = {
  title?: string;
  sub_title?: string;
  certificationItems?: CertificationItem[];
};

const CertificationsSection = () => {
  const { data: portfolioData } = usePortfolio();
  if (!portfolioData) return null;

  // certificationData is emitted by the portfolio mapper when the member has
  // visible certifications; older/mock payloads may not include it at all.
  const resumeData = portfolioData.resumeData as typeof portfolioData.resumeData & {
    certificationData?: CertificationData;
  };
  const certificationData = resumeData.certificationData;
  const items = certificationData?.certificationItems ?? [];
  if (items.length === 0) return null;

  const title = certificationData?.title || "Certifications";
  const subTitle =
    certificationData?.sub_title ||
    "Industry-recognised credentials that validate expertise and a commitment to continuous learning.";

  return (
    <div
      className="bg-gradient-to-b from-slate-950 via-emerald-950/20 to-slate-950 border-t border-emerald-900/30 pt-16 md:pt-20"
      id="certifications"
    >
      <div className="section-container">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            <span className="gradient-text">{title}</span>
          </h2>
          <p className="text-gray-400">{subTitle}</p>
        </div>

        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          {items.map((item, index) => (
            <AppCard key={`${item.name || "certification"}-${index}`}>
              <div className="relative z-10 flex flex-col h-full">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <div>
                    <h3 className="text-xl md:text-2xl font-bold text-white mb-1 group-hover:text-emerald-300 transition-colors duration-300">
                      {item.name}
                    </h3>
                    {item.issuer && (
                      <p className="text-emerald-400 font-medium">
                        {item.issuer}
                      </p>
                    )}
                  </div>
                  <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-600/20 to-teal-600/20 border border-emerald-500/30 flex items-center justify-center group-hover:border-emerald-400/70 transition-all duration-300">
                    <i className="fa fa-certificate text-emerald-300 text-lg"></i>
                  </div>
                </div>

                {(item.issueDate || item.expiryDate) && (
                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-400 mt-1 mb-3">
                    {item.issueDate && (
                      <span className="flex items-center group-hover:text-gray-300 transition-colors duration-300">
                        <i className="far fa-calendar mr-2"></i>
                        <em>Issued {item.issueDate}</em>
                      </span>
                    )}
                    {item.expiryDate && (
                      <span className="flex items-center group-hover:text-gray-300 transition-colors duration-300">
                        <i className="far fa-clock mr-2"></i>
                        <em>Expires {item.expiryDate}</em>
                      </span>
                    )}
                  </div>
                )}

                {item.description && (
                  <p className="text-gray-400 text-sm mb-3 group-hover:text-gray-300 transition-colors duration-300">
                    {item.description}
                  </p>
                )}

                {(item.credentialId || item.credentialUrl) && (
                  <div className="mt-auto pt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                    {item.credentialId && (
                      <span className="text-gray-500">
                        Credential ID:{" "}
                        <span className="text-gray-300">
                          {item.credentialId}
                        </span>
                      </span>
                    )}
                    {item.credentialUrl && (
                      <a
                        href={item.credentialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center text-emerald-400 hover:text-cyan-300 font-medium transition-colors duration-300 hover:underline"
                      >
                        <i className="fa fa-external-link-alt mr-2"></i>
                        Verify credential
                      </a>
                    )}
                  </div>
                )}
              </div>
            </AppCard>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CertificationsSection;
