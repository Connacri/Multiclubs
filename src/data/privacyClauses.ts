import type { EnrollmentApplication, Member } from '../types/pulseclub';

export interface InsurancePlanOption {
  id: 'basique_rc' | 'confort_corporelle' | 'premium_competition';
  label: string;
  annualPriceDzd: number;
  coverageSummary: string;
  highlights: string[];
}

export const INSURANCE_PLANS: InsurancePlanOption[] = [
  {
    id: 'basique_rc',
    label: 'RC Essentielle',
    annualPriceDzd: 1200,
    coverageSummary: 'Responsabilité civile obligatoire en salle',
    highlights: ['Dommages matériels aux tiers', 'Accès entraînements réguliers', 'Attestation incluse'],
  },
  {
    id: 'confort_corporelle',
    label: 'Confort & Corporelle',
    annualPriceDzd: 2400,
    coverageSummary: 'RC + accidents corporels & frais médicaux sportifs',
    highlights: ['Frais médicaux d’urgence (plafond 150 000 DA)', 'Assistance rééducation', 'Valable multi-clubs'],
  },
  {
    id: 'premium_competition',
    label: 'Compétition Élite',
    annualPriceDzd: 3800,
    coverageSummary: 'Couverture intégrale entraînements, tournois & déplacements',
    highlights: ['Tournois officiels inter-clubs couverts', 'Plafond médical 300 000 DA', 'Indemnisation blessures sportives'],
  },
];

export interface PrivacyClause {
  id: 'dataProcessing' | 'biometricSelfie' | 'medicalInsurance' | 'clubRules';
  title: string;
  summary: string;
  detail: string;
  required: boolean;
}

export const PRIVACY_CLAUSES: PrivacyClause[] = [
  {
    id: 'dataProcessing',
    title: 'Traitement des données personnelles (Loi 18-07)',
    summary: 'Confidentialité stricte des données d’identité et de contact.',
    detail:
      'Vos données nominatives, coordonnées et historiques sportifs sont chiffrés et stockés uniquement pour la gestion de votre adhésion, de vos réservations et de la relation club. Aucune donnée n’est vendue ni cédée à des tiers non autorisés. Vous disposez d’un droit d’accès, de rectification et d’effacement auprès de la direction du club.',
    required: true,
  },
  {
    id: 'biometricSelfie',
    title: 'Vérification d’identité par selfie',
    summary: 'Contrôle visuel unique réservé à l’équipe de validation du club.',
    detail:
      'La photographie selfie capturée via le stepper sert exclusivement à confirmer la concordance entre le titulaire du dossier et la pièce d’identité déposée. Elle est accessible uniquement aux administrateurs habilités lors de la revue et pour l’édition de votre attestation officielle.',
    required: true,
  },
  {
    id: 'medicalInsurance',
    title: 'Certificat médical & police d’assurance sportive',
    summary: 'Transmission encadrée à l’assureur partenaire en cas de souscription.',
    detail:
      'Le certificat d’aptitude médicale est conservé confidentiellement à des fins de sécurité sportive et de conformité légale. En cas de souscription à une assurance RC/corporelle, les informations strictement nécessaires sont communiquées à la compagnie d’assurance pour l’émission de la police et la couverture sinistre.',
    required: true,
  },
  {
    id: 'clubRules',
    title: 'Charte éthique & règlement intérieur multi-clubs',
    summary: 'Respect des équipements, des horaires et des règles de courtoisie.',
    detail:
      'L’adhérent s’engage à respecter les consignes d’hygiène et de sécurité dans chaque salle, la bienveillance envers les autres membres et les coachs, ainsi que les conditions d’annulation de séance. Tout manquement grave peut entraîner la suspension du badge d’accès.',
    required: true,
  },
];

export const DOC_SLOTS = [
  {
    kind: 'identite' as const,
    label: 'Pièce d’identité (CNI / Passeport)',
    description: 'Recto-verso lisible (PDF, JPG ou PNG)',
    required: true,
  },
  {
    kind: 'medical' as const,
    label: 'Certificat médical d’aptitude',
    description: 'Daté de moins de 3 mois',
    required: true,
  },
  {
    kind: 'photo' as const,
    label: 'Photo d’identité récente',
    description: 'Fond clair pour badge et attestation',
    required: true,
  },
  {
    kind: 'residence_assurance' as const,
    label: 'Justificatif résidence / ancienne assurance',
    description: 'Optionnel — accélère la validation',
    required: false,
  },
];

/**
 * Provides initial realistic enrollment dossiers derived from seeded members
 * when an existing local DB has not yet stored `enrollments`.
 */
export function buildDefaultEnrollments(members: Member[]): EnrollmentApplication[] {
  const first = members[0];
  const second = members[1];
  const third = members[2];
  const results: EnrollmentApplication[] = [];

  if (first) {
    results.push({
      id: 'enr-seed-1',
      referenceCode: 'INS-2026-0101',
      memberId: first.id,
      fullName: first.fullName,
      email: first.email,
      phone: first.phone,
      birthDate: '1997-04-12',
      age: first.age || 28,
      gender: first.gender || 'homme',
      emergencyContact: first.emergencyContact,
      clubId: first.clubId,
      disciplines: first.disciplines,
      planType: first.planType,
      insuranceIncluded: true,
      insurancePlan: 'premium_competition',
      insurancePolicyNumber: 'ASS-DZ-2026-88412',
      documents: [
        {
          kind: 'identite',
          label: 'Pièce d’identité (CNI / Passeport)',
          fileName: 'cni_recto_verso.pdf',
          fileSizeKb: 420,
          mimeType: 'application/pdf',
          uploadedAt: '2026-02-02T09:15:00.000Z',
        },
        {
          kind: 'medical',
          label: 'Certificat médical d’aptitude',
          fileName: 'certificat_medical_sport.pdf',
          fileSizeKb: 280,
          mimeType: 'application/pdf',
          uploadedAt: '2026-02-02T09:16:00.000Z',
        },
        {
          kind: 'photo',
          label: 'Photo d’identité récente',
          fileName: 'portrait_badge.jpg',
          fileSizeKb: 165,
          mimeType: 'image/jpeg',
          uploadedAt: '2026-02-02T09:17:00.000Z',
        },
      ],
      selfieVerifiedAt: '2026-02-02T09:20:00.000Z',
      selfieMethod: 'camera',
      privacyConsents: {
        dataProcessing: true,
        biometricSelfie: true,
        medicalInsurance: true,
        clubRules: true,
        acceptedAt: '2026-02-02T09:21:00.000Z',
      },
      status: 'valide',
      submittedAt: '2026-02-02T09:22:00.000Z',
      reviewedAt: '2026-02-02T14:05:00.000Z',
      reviewedBy: 'Amira Benali',
      attestationNumber: 'ATT-DZ-2026-00418',
    });
  }

  if (second) {
    results.push({
      id: 'enr-seed-2',
      referenceCode: 'INS-2026-0102',
      memberId: second.id,
      fullName: second.fullName,
      email: second.email,
      phone: second.phone,
      birthDate: '1999-09-24',
      age: second.age || 26,
      gender: second.gender || 'femme',
      emergencyContact: second.emergencyContact,
      clubId: second.clubId,
      disciplines: second.disciplines,
      planType: second.planType,
      insuranceIncluded: true,
      insurancePlan: 'confort_corporelle',
      insurancePolicyNumber: 'ASS-DZ-2026-88495',
      documents: [
        {
          kind: 'identite',
          label: 'Pièce d’identité (CNI / Passeport)',
          fileName: 'passeport_scan.jpg',
          fileSizeKb: 512,
          mimeType: 'image/jpeg',
          uploadedAt: '2026-02-14T11:10:00.000Z',
        },
        {
          kind: 'medical',
          label: 'Certificat médical d’aptitude',
          fileName: 'certif_med_fev.pdf',
          fileSizeKb: 310,
          mimeType: 'application/pdf',
          uploadedAt: '2026-02-14T11:11:00.000Z',
        },
      ],
      selfieVerifiedAt: '2026-02-14T11:14:00.000Z',
      selfieMethod: 'upload',
      privacyConsents: {
        dataProcessing: true,
        biometricSelfie: true,
        medicalInsurance: true,
        clubRules: true,
        acceptedAt: '2026-02-14T11:15:00.000Z',
      },
      status: 'en_attente',
      submittedAt: '2026-02-14T11:16:00.000Z',
    });
  }

  if (third) {
    results.push({
      id: 'enr-seed-3',
      referenceCode: 'INS-2026-0103',
      memberId: third.id,
      fullName: third.fullName,
      email: third.email,
      phone: third.phone,
      birthDate: '1993-01-19',
      age: third.age || 33,
      gender: third.gender || 'homme',
      emergencyContact: third.emergencyContact,
      clubId: third.clubId,
      disciplines: third.disciplines,
      planType: third.planType,
      insuranceIncluded: true,
      insurancePlan: 'basique_rc',
      insurancePolicyNumber: 'ASS-DZ-2026-88510',
      documents: [
        {
          kind: 'identite',
          label: 'Pièce d’identité (CNI / Passeport)',
          fileName: 'cni_biometrique.jpg',
          fileSizeKb: 380,
          mimeType: 'image/jpeg',
          uploadedAt: '2026-02-10T16:30:00.000Z',
        },
        {
          kind: 'medical',
          label: 'Certificat médical d’aptitude',
          fileName: 'aptitude_sportive.pdf',
          fileSizeKb: 245,
          mimeType: 'application/pdf',
          uploadedAt: '2026-02-10T16:31:00.000Z',
        },
        {
          kind: 'photo',
          label: 'Photo d’identité récente',
          fileName: 'photo_identite.png',
          fileSizeKb: 195,
          mimeType: 'image/png',
          uploadedAt: '2026-02-10T16:32:00.000Z',
        },
      ],
      selfieVerifiedAt: '2026-02-10T16:35:00.000Z',
      selfieMethod: 'camera',
      privacyConsents: {
        dataProcessing: true,
        biometricSelfie: true,
        medicalInsurance: true,
        clubRules: true,
        acceptedAt: '2026-02-10T16:36:00.000Z',
      },
      status: 'en_revue',
      submittedAt: '2026-02-10T16:36:30.000Z',
    });
  }

  return results;
}
