import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  where,
  documentId,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
  type FirestoreError,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { associationDb, db, ensureAnonymousUser, ensureAssociationAnonymousUser } from "./firebase";

type BookingStatus = "booked" | "completed";
type ActivityCategory = "association" | "association_free" | "therapist_action";
type ApprovalStatus = "draft" | "pending" | "approved";

type Booking = {
  id: string;
  booking_date: string;
  therapist_name: string;
  therapist_role: string | null;
  therapist_email?: string | null;
  additional_coordinator_name: string | null;
  additional_coordinator_role: string | null;
  third_coordinator_name?: string | null;
  third_coordinator_role?: string | null;
  fourth_coordinator_name?: string | null;
  fourth_coordinator_role?: string | null;
  coordinator_photo_url: string | null;
  additional_coordinator_photo_url: string | null;
  third_coordinator_photo_url?: string | null;
  fourth_coordinator_photo_url?: string | null;
  action_time: string | null;
  topic: string | null;
  description: string | null;
  event_type: string | null;
  mode: string | null;
  location?: string | null;
  image_url: string | null;
  detail_image_url: string | null;
  long_description: string | null;
  audience: string | null;
  program_details: string | null;
  activity_category: ActivityCategory;
  general_price: string | null;
  registration_form_mode?: "shared" | "custom";
  registration_form_url?: string | null;
  offers_member_discount: boolean;
  member_price: string | null;
  requested_public: boolean;
  approval_status: ApprovalStatus;
  owner_uid: string;
  owner_name?: string | null;
  status: BookingStatus;
  is_public: boolean;
  series_id?: string | null;
  series_frequency?: "once" | "monthly" | "twice_monthly" | "custom";
  series_total?: number;
  series_session?: number;
};

type TherapistDirectoryItem = {
  id: string;
  name: string;
  photo: string | null;
  city: string | null;
  profession: string | null;
  email?: string | null;
};


type MonthItem = {
  key: string;
  label: string;
  year: number;
  month: number;
};

const PLACEHOLDER = "Θα συμπληρωθεί αργότερα";
const GOOGLE_EVENT_FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSd1E_RXqlTxeZKNpZq1CNwFJDYKQpeez42yD74memDjNdCOCQ/viewform";

/*
 * GOOGLE FORM AUTO-PREFILL
 * ------------------------
 * Google Forms cannot create a new question from a public URL. Create ONCE a
 * short-answer question in the Google Form named e.g. «Δράση / Σεμινάριο».
 * The verified pre-filled URL is now included directly in the app. An optional
 * VITE_GOOGLE_EVENT_FORM_PREFILL_URL can still override it later if the form changes.
