import { getCurrentAcademicYear } from "@/lib/utils";
import type { Society } from "../types";

const year = getCurrentAcademicYear();

const club = (
  id: string,
  name: string,
  acronym: string,
  vision: string,
  mission: string,
  status: Society["status"],
): Society => ({ id, name, acronym, vision, mission, status, academicYear: year });

/** Demo data: generic college clubs. Replace with API data from the backend. */
export const mockSocieties: Society[] = [
  club("1", "Computer Science Club", "CSC", "A community of confident, curious programmers.", "Run workshops, hackathons and peer-learning sessions.", "Pending"),
  club("2", "Robotics & Automation Club", "RAC", "Build robots that solve real problems.", "Hands-on projects, competitions and mentoring.", "Completed"),
  club("3", "Electronics Society", "ELX", "Strong fundamentals in electronics and embedded systems.", "Circuit design labs, maker sessions and expert talks.", "Pending"),
  club("4", "Artificial Intelligence Forum", "AIF", "Responsible, practical AI for everyone.", "Reading groups, projects and industry exposure in AI/ML.", "Completed"),
  club("5", "Cyber Security Club", "CSY", "Secure-by-default engineers.", "CTFs, awareness drives and security workshops.", "Not Started"),
  club("6", "Women in Technology", "WIT", "An inclusive tech community.", "Mentoring, leadership programs and networking.", "Completed"),
  club("7", "Entrepreneurship Cell", "ECELL", "Turn student ideas into ventures.", "Startup talks, pitch events and incubation support.", "Pending"),
  club("8", "Photography & Media Club", "PMC", "Tell stories through visuals.", "Photo walks, editing workshops and event coverage.", "Pending"),
  club("9", "Literary & Debate Society", "LDS", "Confident speakers and thoughtful writers.", "Debates, quizzes, and creative writing events.", "Not Started"),
  club("10", "Sustainability Club", "SUS", "A greener campus.", "Awareness drives, clean-ups and green-tech projects.", "Pending"),
  club("11", "Sports & Wellness Club", "SWC", "Healthy body, sharp mind.", "Tournaments, fitness camps and wellness sessions.", "Completed"),
  club("12", "Social Outreach Cell", "SOC", "Technology and service for the community.", "Volunteering, teaching drives and donation campaigns.", "Pending"),
];
