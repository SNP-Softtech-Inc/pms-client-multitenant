// One chat bubble (v1.53.0 layout and attachment fix).
import React from "react";
import { render, screen } from "@testing-library/react";
import ChatMessage from "./ChatMessage";

const base = { _id: "m1", time: new Date().toISOString(), isRead: true };
const show = (message, props = {}) =>
  render(
    <ul>
      <ChatMessage message={{ ...base, message }} mine={false} grouped={false} senderName="Giri Team" {...props} />
    </ul>
  );

const fileHtml = (name, size) => `<div>
  <a href="https://files.example.test/f" target="_blank" rel="noopener noreferrer">
    📎 ${name} <span>(${size})</span>
  </a>
</div>`;

test("attachments show as file cards, without the blank lines between them", () => {
  show(fileHtml("SNP Tax & Financials-2022.pdf", "36 KB") + "\n\n" + fileHtml("2024 chat.pdf", "52 KB"));
  const cards = screen.getAllByRole("link");
  expect(cards).toHaveLength(2);
  cards.forEach((card) => expect(card).toHaveClass("chat-file"));
  expect(screen.getByText("SNP Tax & Financials-2022.pdf")).toBeInTheDocument();
  expect(screen.getByText("52 KB")).toBeInTheDocument();
  const content = screen.getByTestId("chat-message-content");
  expect(content).not.toHaveClass("whitespace-pre-wrap");
  expect(content.innerHTML).not.toMatch(/\n/);
});

test("a plain-text message keeps its line breaks", () => {
  show("Line one\nLine two");
  expect(screen.getByTestId("chat-message-content")).toHaveClass("whitespace-pre-wrap");
});

test("formatted messages use paragraph spacing, not kept whitespace", () => {
  show("<p>Dear Kotla,</p>\n<p>Please upload the W-2.</p>");
  expect(screen.getByTestId("chat-message-content")).not.toHaveClass("whitespace-pre-wrap");
  expect(screen.getByText("Dear Kotla,")).toBeInTheDocument();
  expect(screen.getByText("Please upload the W-2.")).toBeInTheDocument();
});

test("bubbles are wider on phones and narrower on large screens", () => {
  show("<p>Hi</p>");
  expect(screen.getByTestId("chat-message-row")).toHaveClass("max-w-[88%]", "sm:max-w-[75%]", "lg:max-w-[65%]");
});

test("sender name shows on the first message of a group", () => {
  show("<p>Hi</p>");
  expect(screen.getByText("Giri Team")).toBeInTheDocument();
});
