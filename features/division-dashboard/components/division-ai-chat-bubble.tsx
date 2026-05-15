"use client";

import { RobotOutlined, SendOutlined } from "@ant-design/icons";
import { Button, Drawer, FloatButton, Input, Typography } from "antd";
import { useEffect, useRef, useState } from "react";

import styles from "./division-ai-chat-bubble.module.scss";

type ChatRole = "user" | "assistant";

type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
};

function createMessageId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${String(Math.random()).slice(2, 10)}`;
}

/** Demo-only replies until a real model API is wired. */
function pickMockAssistantReply(userContent: string): string {
  const raw = userContent.trim();
  if (raw.length === 0) {
    return "メッセージを入力してください。";
  }
  const s = raw.toLowerCase();
  if (/^(hello|hi|こんにちは|chào|xin chào)\b/i.test(raw) || s.length < 6) {
    return "全社ダッシュボードの指標（HL・施設スタッフ）について質問してください。\n※現在はAPI未連携のデモ応答です。";
  }
  if (/hl|ホーム長|homelead|manager/i.test(raw)) {
    return "HLアンケートは「全社サマリー」のカードや「エリア詳細(MGR用)」で確認できます。設問平均・要警戒人数など、見たい指標名を具体的に書いてください（デモ）。";
  }
  if (/staff|スタッフ|nhân viên|nv\b|施設スタッフ/i.test(raw)) {
    return "施設スタッフアンケートはテーマ別に集計されています。「全社サマリー」内のスタッフKPIと課題パネルをご覧ください（デモ）。";
  }
  if (/閾値|threshold|ngưỡng|chỉ số/i.test(raw)) {
    return "調査指標の閾値は設定画面から確認できます（権限により編集は全社のみ）。ダッシュボード上の色分けと連動します（デモ）。";
  }
  return "ご質問ありがとうございます。API連携前のため、この回答は固定デモです。\n指標名（例：全社意欲平均、要警戒人数、スタッフテーマ）を含めると、その話題に沿ったガイドを返します。";
}

export function DivisionAiChatBubble() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "division-ai-welcome",
      role: "assistant",
      text: "全社ダッシュボード用のAIアシスト（デモ）です。指標の見方や画面の場所について質問してください。",
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const scrollListToBottom = () => {
    const el = listRef.current;
    if (el !== null) {
      el.scrollTop = el.scrollHeight;
    }
  };

  useEffect(() => {
    scrollListToBottom();
  }, [messages]);

  const send = async () => {
    const text = input.trim();
    if (text === "" || sending) {
      return;
    }
    const userMsg: ChatMessage = { id: createMessageId(), role: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);
    await new Promise((r) => {
      setTimeout(r, 450);
    });
    const reply = pickMockAssistantReply(text);
    setMessages((prev) => [...prev, { id: createMessageId(), role: "assistant", text: reply }]);
    setSending(false);
  };

  return (
    <div className={`DivisionAiChatBubble ${styles.DivisionAiChatBubble}`}>
      <FloatButton
        type="primary"
        shape="circle"
        icon={<RobotOutlined />}
        tooltip="全社AIアシスト（デモ）"
        aria-label="Open company AI assistant demo"
        style={{ right: 24, bottom: 24 }}
        onClick={() => {
          setOpen(true);
        }}
      />
      <Drawer
        title={
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <RobotOutlined aria-hidden />
            全社AIアシスト
          </span>
        }
        placement="right"
        size={400}
        onClose={() => {
          setOpen(false);
        }}
        open={open}
        destroyOnClose={false}
        styles={{ body: { paddingBottom: 16 } }}
      >
        <div className={styles.drawerBody}>
          <p className={styles.intro}>
            デモ版：入力内容に応じた固定文を返します。本番では社内ポリシーに沿ったモデルAPIを接続してください。
          </p>
          <div ref={listRef} className={styles.messageList} role="log" aria-live="polite">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`${styles.messageRow} ${
                  m.role === "user" ? styles.messageRowUser : styles.messageRowAssistant
                }`}
              >
                <div
                  className={`${styles.bubble} ${
                    m.role === "user" ? styles.bubbleUser : styles.bubbleAssistant
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {sending ? (
              <Typography.Text type="secondary" className={styles.intro}>
                応答を準備しています…
              </Typography.Text>
            ) : null}
          </div>
          <div className={styles.composer}>
            <Input.TextArea
              value={input}
              placeholder="例：HLの要警戒人数はどこで見ますか？"
              autoSize={{ minRows: 2, maxRows: 5 }}
              disabled={sending}
              onChange={(e) => {
                setInput(e.target.value);
              }}
              onPressEnter={(e) => {
                if (!e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <div className={styles.composerActions}>
              <Button type="primary" icon={<SendOutlined />} loading={sending} onClick={() => void send()}>
                送信
              </Button>
            </div>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
