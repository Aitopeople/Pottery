import { sample } from "@/lib/sample";
import type { SettingsContent } from "./parts/types";

/*
 * The example domain: workspace details and notification preferences. This is the only file
 * that knows it. To make the page yours, rewrite this file with your own settings: whose they are, the
 * groups, each field with its rules and help, and the saved values. A value the brief does not give is
 * asked about or marked as an assumption, never copied from here.
 */

export interface WorkspaceSettings {
  workspaceName: string;
  email: string;
  phone: string;
  notifyMemberJoined: boolean;
  notifyDeadline: boolean;
  reminderMinutes: number;
}

/** The saved values the page is built for. */
export type Values = WorkspaceSettings;

export const content: SettingsContent<WorkspaceSettings> = {
  title: sample({ en: "Workspace settings", ko: "작업 공간 설정" }),
  description: sample({ en: "Update workspace details and email notifications.", ko: "작업 공간 정보와 이메일 알림을 변경할 수 있어요." }),
  sections: [
    {
      id: "workspace",
      legend: sample({ en: "Workspace details", ko: "작업 공간 정보" }),
      fields: [
        {
          name: "workspaceName",
          kind: "text",
          label: sample({ en: "Workspace name", ko: "작업 공간 이름" }),
          description: sample({ en: "Shown in the sidebar and invitations. Up to 40 characters.", ko: "사이드바와 초대장에 표시돼요. 40자까지 쓸 수 있어요." }),
          required: true,
          maxLength: 40,
          errors: { valueMissing: sample({ en: "Enter a workspace name", ko: "작업 공간 이름을 입력해 주세요" }) },
        },
        {
          name: "email",
          kind: "email",
          label: sample({ en: "Contact email", ko: "대표 이메일" }),
          description: sample({ en: "This address receives workspace notifications.", ko: "작업 공간 알림을 이 주소로 보내요." }),
          required: true,
          autoComplete: "email",
          errors: {
            valueMissing: sample({ en: "Enter an email address", ko: "이메일 주소를 입력해 주세요" }),
            typeMismatch: sample({ en: "Enter the whole address, like name@example.com", ko: "name@example.com처럼 전체 주소를 입력해 주세요" }),
          },
        },
        {
          name: "phone",
          kind: "tel",
          label: sample({ en: "Contact number", ko: "연락처" }),
          description: sample({ en: "Optional. Visible to workspace members.", ko: "선택 사항이에요. 구성원에게만 보여요." }),
          autoComplete: "tel",
          pattern: "[0-9\\-]{9,13}",
          errors: { patternMismatch: sample({ en: "Enter digits and hyphens only, like 02-1234-5678", ko: "02-1234-5678처럼 숫자와 하이픈만 입력해 주세요" }) },
        },
      ],
    },
    {
      id: "notifications",
      legend: sample({ en: "Email notifications", ko: "이메일 알림" }),
      description: sample({ en: "Notices go to the contact email above.", ko: "알림은 위의 대표 이메일로 보내요." }),
      fields: [
        { name: "notifyMemberJoined", kind: "checkbox", label: sample({ en: "Email me when a member joins", ko: "새 구성원이 참여하면 이메일 받기" }) },
        { name: "notifyDeadline", kind: "checkbox", label: sample({ en: "Send reminders before deadlines", ko: "마감 전에 알림 받기" }) },
        {
          name: "reminderMinutes",
          kind: "number",
          label: sample({ en: "Reminder lead time (minutes)", ko: "사전 알림 시간(분)" }),
          description: sample({ en: "How many minutes before a deadline to send a reminder, from 1 to 999.", ko: "마감 몇 분 전에 알림을 받을지 1~999 사이로 정하세요." }),
          required: true,
          min: 1,
          max: 999,
          errors: {
            valueMissing: sample({ en: "Enter a number from 1 to 999", ko: "1~999 사이의 숫자를 입력해 주세요" }),
            rangeUnderflow: sample({ en: "Enter 1 or more", ko: "1 이상으로 입력해 주세요" }),
            rangeOverflow: sample({ en: "Enter 999 or less", ko: "999 이하로 입력해 주세요" }),
          },
        },
      ],
    },
  ],
  values: {
    workspaceName: sample({ en: "Design team", ko: "디자인 팀" }),
    email: "team@example.com",
    phone: "02-6952-1048",
    notifyMemberJoined: true,
    notifyDeadline: false,
    reminderMinutes: 5,
  },
};

/** For the stories: the worst real values, a typed value a field refuses, a change, and a value only the server refuses. */
export const samples = {
  /** The longest values a workspace can have: a 40-character name, a long address. */
  longest: {
    workspaceName: sample({ en: "Product Design and User Experience Group", ko: "제품 디자인과 디지털 접근성 개선을 위한 사용자 경험 연구팀" }),
    email: "design.research.and.accessibility@team.example.com",
  } satisfies Partial<WorkspaceSettings>,
  /** An email typed without its @. */
  invalid: { name: "email", value: "team.example.com" },
  /** A new workspace name, typed before saving. */
  changed: { name: "workspaceName", value: sample({ en: "Product design team", ko: "제품 디자인 팀" }) },
  /** Another workspace already uses this email. */
  refused: {
    name: "email",
    message: sample({
      en: "Another workspace already uses this email. Enter a different one",
      ko: "다른 작업 공간에서 이미 쓰는 이메일이에요. 다른 이메일을 입력해 주세요",
    }),
  },
} as const;
