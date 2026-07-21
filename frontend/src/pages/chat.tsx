import { useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import Layout from '@/components/Layout';
import api from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Dialog } from '@/components/ui/Dialog';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import { 
  Hash, Send, Plus, Users, Sparkles, Smile, Paperclip, 
  Reply, Edit2, Trash2, X, FileText, Image as ImageIcon, CornerUpRight
} from 'lucide-react';
import * as signalR from '@microsoft/signalr';
import dynamic from 'next/dynamic';

const Picker = dynamic(() => import('emoji-picker-react'), { ssr: false });

interface Channel {
  id: string;
  name: string;
  type: string;
  projectId: string | null;
  createdAt: string;
}

interface Message {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  message: string;
  attachmentUrl: string | null;
  replyToMessageId: string | null;
  replyToSenderName: string | null;
  replyToMessageText: string | null;
  isEdited: boolean;
  isDeleted: boolean;
  createdAt: string;
}

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export default function Chat() {
  const { user, token } = useSelector((state: RootState) => state.auth);

  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  // Input & Edit/Reply states
  const [text, setText] = useState('');
  const [isNewChannelOpen, setIsNewChannelOpen] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelType, setNewChannelType] = useState('Public');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  
  // Custom states for features
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [attachment, setAttachment] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Mentions
  const [showMentions, setShowMentions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [connection, setConnection] = useState<signalR.HubConnection | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isImageUrl = (url: string) => {
    if (!url) return false;
    const cleanUrl = url.split('?')[0];
    const extension = cleanUrl.split('.').pop()?.toLowerCase() || '';
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(extension);
  };

  const getFileName = (url: string) => {
    if (!url) return 'Attachment';
    const parts = url.split('/');
    const rawName = parts[parts.length - 1];
    const guidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}_/i;
    return decodeURIComponent(rawName.replace(guidRegex, ''));
  };

  // Fetch lookups and channels
  const fetchChannels = async () => {
    try {
      const res = await api.get('/chats/channels');
      setChannels(res.data);
      if (res.data.length > 0 && !selectedChannel) {
        setSelectedChannel(res.data[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/employees');
      setEmployees(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMessages = async (channelId: string) => {
    try {
      const res = await api.get(`/chats/channels/${channelId}/messages`);
      setMessages(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // 1. Establish SignalR connection and start it
  useEffect(() => {
    if (!token) return;

    const apiBaseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5120';
    const newConnection = new signalR.HubConnectionBuilder()
      .withUrl(`${apiBaseURL}/hubs/chat?access_token=${token}`, {
        skipNegotiation: true,
        transport: signalR.HttpTransportType.WebSockets
      })
      .withAutomaticReconnect()
      .build();

    setConnection(newConnection);

    const startConnection = async () => {
      try {
        await newConnection.start();
        console.log('SignalR connected successfully.');
        setIsConnected(true);
      } catch (err) {
        console.error('SignalR connection error:', err);
      }
    };
    
    startConnection();

    return () => {
      newConnection.stop();
      setIsConnected(false);
    };
  }, [token]);

  // 2. Bind events
  useEffect(() => {
    if (!connection || !isConnected) return;

    const onReceiveMessage = (msg: Message) => {
      if (msg.channelId === selectedChannel?.id) {
        setMessages((prev) => {
          if (prev.some(m => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      }
    };

    const onMessageEdited = (edited: { id: string, channelId: string, message: string, isEdited: boolean }) => {
      if (edited.channelId === selectedChannel?.id) {
        setMessages(prev => prev.map(m => m.id === edited.id ? { ...m, message: edited.message, isEdited: true } : m));
      }
    };

    const onMessageDeleted = (deleted: { id: string, channelId: string, isDeleted: boolean }) => {
      if (deleted.channelId === selectedChannel?.id) {
        setMessages(prev => prev.map(m => m.id === deleted.id ? { ...m, message: 'This message was deleted', isDeleted: true, attachmentUrl: null } : m));
      }
    };

    connection.on('ReceiveMessage', onReceiveMessage);
    connection.on('MessageEdited', onMessageEdited);
    connection.on('MessageDeleted', onMessageDeleted);

    return () => {
      connection.off('ReceiveMessage', onReceiveMessage);
      connection.off('MessageEdited', onMessageEdited);
      connection.off('MessageDeleted', onMessageDeleted);
    };
  }, [connection, isConnected, selectedChannel]);

  // 3. Handle fetching messages
  useEffect(() => {
    if (selectedChannel) {
      fetchMessages(selectedChannel.id);
    }
  }, [selectedChannel]);

  // 4. Handle joining/leaving channels in SignalR group
  useEffect(() => {
    if (!connection || !selectedChannel || !isConnected) return;

    connection.invoke('JoinChannel', selectedChannel.id)
      .catch(err => console.error("Error joining channel:", err));

    return () => {
      if (connection.state === signalR.HubConnectionState.Connected) {
        connection.invoke('LeaveChannel', selectedChannel.id)
          .catch(err => console.error("Error leaving channel:", err));
      }
    };
  }, [selectedChannel, connection, isConnected]);

  useEffect(() => {
    fetchChannels();
    fetchEmployees();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!text.trim() && !attachment) || !selectedChannel) return;

    const msgText = text;
    const currentAttachment = attachment;
    const replyId = replyingTo?.id || null;

    setText('');
    setAttachment(null);
    setReplyingTo(null);
    setShowEmojiPicker(false);

    try {
      if (editingMessage) {
        const editingId = editingMessage.id;
        setEditingMessage(null);
        await api.put(`/chats/messages/${editingId}`, {
          message: msgText
        });
        
        // Optimistic update
        setMessages(prev => prev.map(m => m.id === editingId ? { ...m, message: msgText, isEdited: true } : m));
      } else {
        const res = await api.post(`/chats/channels/${selectedChannel.id}/messages`, {
          message: msgText,
          attachmentUrl: currentAttachment,
          replyToMessageId: replyId
        });

        // Add to state immediately to prevent delay
        const newMsg = res.data;
        setMessages(prev => {
          if (prev.some(m => m.id === newMsg.id)) return prev;
          return [...prev, newMsg];
        });
      }
    } catch (err) {
      console.error(err);
      alert('Message failed to send.');
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!confirm('Are you sure you want to delete this message?')) return;
    try {
      await api.delete(`/chats/messages/${messageId}`);
      // Optimistic update
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, message: 'This message was deleted', isDeleted: true, attachmentUrl: null } : m));
    } catch (err) {
      console.error(err);
      alert('Failed to delete message.');
    }
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/chats/channels', {
        name: newChannelName,
        type: 'Group',
        projectId: null,
        memberIds: selectedMemberIds
      });
      setIsNewChannelOpen(false);
      setNewChannelName('');
      setSelectedMemberIds([]);
      fetchChannels();
      setSelectedChannel(res.data);
    } catch (err) {
      console.error(err);
      alert('Failed to create channel.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      const res = await api.post('/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      setAttachment(res.data.url);
    } catch (err) {
      console.error(err);
      alert('File upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const onEmojiClick = (event: any, emojiObject: any) => {
    setText(prev => prev + emojiObject.emoji);
    setShowEmojiPicker(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setText(value);

    // Mentions logic
    const words = value.split(' ');
    const lastWord = words[words.length - 1];
    if (lastWord.startsWith('@')) {
      setShowMentions(true);
      setMentionQuery(lastWord.substring(1));
    } else {
      setShowMentions(false);
    }
  };

  const selectMention = (emp: Employee) => {
    const words = text.split(' ');
    words[words.length - 1] = `@${emp.firstName} ${emp.lastName} `;
    setText(words.join(' '));
    setShowMentions(false);
  };

  const renderMessageText = (text: string) => {
    if (!text) return null;
    const parts = text.split(/(@[a-zA-Z0-9_\-\s]+)/g);
    return parts.map((part, index) => {
      if (part.startsWith('@')) {
        const name = part.substring(1).trim();
        const match = employees.find(
          (emp) => `${emp.firstName} ${emp.lastName}`.toLowerCase() === name.toLowerCase() ||
                   emp.firstName.toLowerCase() === name.toLowerCase()
        );
        if (match) {
          return (
            <span key={index} className="bg-primary/20 text-primary font-bold px-1 rounded hover:underline cursor-pointer">
              {part}
            </span>
          );
        }
      }
      return part;
    });
  };

  const toggleMemberSelection = (id: string) => {
    setSelectedMemberIds(prev =>
      prev.includes(id) ? prev.filter(mid => mid !== id) : [...prev, id]
    );
  };

  const filteredEmployees = employees.filter(emp => 
    `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(mentionQuery.toLowerCase())
  );

  return (
    <Layout title="Collaboration Hub">
      <Head>
        <title>Channels | Workforce Portal</title>
      </Head>

      <div className="flex h-[80vh] w-full rounded-2xl border border-border/80 overflow-hidden bg-card/60 backdrop-blur-xl shadow-2xl transition-all duration-300">
        
        {/* Channels Sidebar (Left Panel) */}
        <aside className="w-80 border-r border-border/60 bg-card/80 flex flex-col">
          <div className="p-4 border-b border-border/60 flex items-center justify-between bg-card/50">
            <div>
              <h3 className="font-bold text-sm tracking-tight text-foreground font-outfit">Team Channels</h3>
              <p className="text-xxs text-muted-foreground">Sync up in public/private channels.</p>
            </div>
            <Button size="icon" variant="ghost" onClick={() => setIsNewChannelOpen(true)} className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full transition-all duration-300">
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            {loading ? (
              <div className="flex h-40 w-full items-center justify-center">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
              </div>
            ) : channels.length === 0 ? (
              <div className="text-center py-10 text-xs text-muted-foreground">No channels joined yet.</div>
            ) : (
              channels.map(c => {
                const isActive = selectedChannel?.id === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      setSelectedChannel(c);
                      setReplyingTo(null);
                      setEditingMessage(null);
                    }}
                    className={`group flex w-full items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold tracking-tight transition-all duration-300 ${
                      isActive
                        ? 'bg-primary/10 text-primary shadow-sm'
                        : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                    }`}
                  >
                    <Hash className={`h-4.5 w-4.5 shrink-0 transition-transform duration-300 group-hover:scale-110 ${
                      isActive ? 'text-primary' : 'text-muted-foreground/60'
                    }`} />
                    <span className="truncate flex-1 text-left">{c.name}</span>
                    {isActive && <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Message Stream Area (Right Panel) */}
        <section className="flex-1 flex flex-col bg-muted/5 relative">
          
          {selectedChannel ? (
            <>
              {/* Channel Header */}
              <div className="h-16 border-b border-border/60 bg-card/80 px-6 flex items-center justify-between backdrop-blur-md z-10">
                <div className="flex items-center gap-2">
                  <Hash className="h-5 w-5 text-primary shrink-0 animate-pulse" />
                  <div>
                    <h4 className="font-bold text-sm font-outfit text-foreground">{selectedChannel.name}</h4>
                    <p className="text-xxs text-muted-foreground">{selectedChannel.type} Channel</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xxs text-emerald-500 font-semibold bg-emerald-500/10 px-3 py-1 rounded-full shadow-sm">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                  Live Sync Active
                </div>
              </div>

              {/* Message History */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gradient-to-b from-card/30 to-muted/10">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center text-xs text-muted-foreground space-y-2">
                    <Hash className="h-10 w-10 text-muted/30" />
                    <p className="font-semibold text-foreground">Welcome to #{selectedChannel.name}!</p>
                    <p className="text-xxs text-muted-foreground/80">This is the start of the message history for this channel.</p>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isOwnMessage = m.senderName === `${user?.firstName} ${user?.lastName}`;
                    
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col max-w-[75%] ${isOwnMessage ? 'ml-auto items-end' : 'items-start'} transition-all duration-300 animate-in fade-in-50 slide-in-from-bottom-2`}
                      >
                        <span className="text-[10px] font-semibold text-muted-foreground/80 mb-1 flex items-center gap-1">
                          <span>{m.senderName}</span>
                          <span>•</span>
                          <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          {m.isEdited && <span className="text-[9px] font-normal italic text-muted-foreground/60">(edited)</span>}
                        </span>

                        {/* Reply block */}
                        {m.replyToMessageId && (
                          <div className="text-[10px] text-muted-foreground/80 border-l-2 border-primary/50 pl-2.5 py-0.5 mb-1 max-w-full truncate bg-primary/5 rounded-r-lg pr-2.5 flex items-center gap-1.5">
                            <CornerUpRight className="h-3 w-3 text-primary/70" />
                            <span className="font-bold text-primary/70">{m.replyToSenderName}</span>: {m.replyToMessageText}
                          </div>
                        )}

                        {/* Message Bubble + Actions wrapper */}
                        <div className={`relative group/bubble flex items-center gap-2 max-w-full ${isOwnMessage ? 'flex-row-reverse' : 'flex-row'}`}>
                          <div
                            className={`rounded-2xl px-4 py-2.5 text-xs shadow-sm ${
                              m.isDeleted
                                ? 'bg-muted/30 text-muted-foreground/50 border border-border/60 italic'
                                : isOwnMessage
                                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-tr-none'
                                : 'bg-card border border-border/80 text-foreground rounded-tl-none'
                            }`}
                          >
                            <div className="whitespace-pre-wrap break-all leading-relaxed">
                              {m.isDeleted ? 'This message was deleted' : renderMessageText(m.message)}
                            </div>

                            {/* Attachment Display */}
                            {!m.isDeleted && m.attachmentUrl && (
                              <div className="mt-2.5 pt-2.5 border-t border-current/10">
                                {isImageUrl(m.attachmentUrl) ? (
                                  <img
                                    src={m.attachmentUrl}
                                    alt="attachment"
                                    className="max-w-xs max-h-56 object-cover rounded-xl border border-border/20 cursor-pointer shadow-sm hover:scale-[1.01] transition-transform duration-300"
                                    onClick={() => window.open(m.attachmentUrl || '')}
                                  />
                                ) : (
                                  <a
                                    href={m.attachmentUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border border-current/20 text-xxs font-bold tracking-wide hover:bg-current/10 transition-all duration-300 ${
                                      isOwnMessage ? 'text-white' : 'text-primary'
                                    }`}
                                  >
                                    <FileText className="h-4.5 w-4.5 shrink-0" />
                                    <span className="truncate max-w-[150px]">{getFileName(m.attachmentUrl)}</span>
                                  </a>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Hover Action Bar - directly next to the bubble */}
                          {!m.isDeleted && (
                            <div className="opacity-0 group-hover/bubble:opacity-100 transition-all duration-200 flex items-center gap-1 bg-card/95 border border-border/80 rounded-xl shadow-lg p-1 hover:scale-105 shrink-0">
                              <button
                                onClick={() => setReplyingTo(m)}
                                className="p-1 hover:bg-muted text-muted-foreground hover:text-foreground rounded-lg transition-colors"
                                title="Reply"
                              >
                                <Reply className="h-3.5 w-3.5" />
                              </button>
                              {isOwnMessage && (
                                <>
                                  <button
                                    onClick={() => {
                                      setEditingMessage(m);
                                      setText(m.message);
                                    }}
                                    className="p-1 hover:bg-muted text-muted-foreground hover:text-foreground rounded-lg transition-colors"
                                    title="Edit"
                                  >
                                    <Edit2 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteMessage(m.id)}
                                    className="p-1 hover:bg-destructive/10 text-destructive rounded-lg transition-colors"
                                    title="Delete"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Mentions dropdown */}
              {showMentions && filteredEmployees.length > 0 && (
                <div className="absolute bottom-20 left-6 z-20 w-64 bg-card/95 border border-border/80 rounded-2xl shadow-2xl max-h-48 overflow-y-auto p-1.5 backdrop-blur-lg animate-in fade-in slide-in-from-bottom-2 duration-350">
                  <div className="text-[10px] font-bold text-muted-foreground/80 px-2.5 py-1.5 uppercase tracking-wider">Mention Team Member</div>
                  {filteredEmployees.map(emp => (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => selectMention(emp)}
                      className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-primary/10 hover:text-primary transition-all text-xs font-semibold flex items-center gap-2"
                    >
                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="truncate">{emp.firstName} {emp.lastName}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Emoji Picker Popover */}
              {showEmojiPicker && (
                <div className="absolute bottom-20 right-6 z-20 shadow-2xl rounded-2xl overflow-hidden border border-border/80 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <Picker onEmojiClick={onEmojiClick} disableSearchBar disableSkinTonePicker />
                </div>
              )}

              {/* Reply / Edit / Attachment Preview bar */}
              {(replyingTo || editingMessage || attachment || uploading) && (
                <div className="px-6 py-3 bg-muted/20 border-t border-border/60 flex items-center justify-between text-xs transition-all duration-300 animate-in slide-in-from-bottom-1">
                  {replyingTo && (
                    <div className="flex items-center justify-between w-full">
                      <span className="text-muted-foreground truncate flex items-center gap-1.5">
                        <Reply className="h-3.5 w-3.5 text-primary shrink-0" />
                        Replying to <span className="font-bold text-primary">@{replyingTo.senderName}</span>: <span className="italic">"{replyingTo.message}"</span>
                      </span>
                      <button onClick={() => setReplyingTo(null)} className="text-muted-foreground hover:text-foreground p-1 hover:bg-muted/50 rounded-full">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  {editingMessage && (
                    <div className="flex items-center justify-between w-full">
                      <span className="text-muted-foreground truncate flex items-center gap-1.5">
                        <Edit2 className="h-3.5 w-3.5 text-primary shrink-0" />
                        Editing message: <span className="italic">"{editingMessage.message}"</span>
                      </span>
                      <button onClick={() => { setEditingMessage(null); setText(''); }} className="text-muted-foreground hover:text-foreground p-1 hover:bg-muted/50 rounded-full">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  {uploading && (
                    <div className="flex items-center gap-2 py-1">
                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                      <span className="text-muted-foreground text-xxs font-medium">Uploading attachment...</span>
                    </div>
                  )}

                  {attachment && !uploading && (
                    <div className="flex items-center justify-between w-full">
                      <span className="text-muted-foreground flex items-center gap-1.5 truncate">
                        {isImageUrl(attachment) ? <ImageIcon className="h-4 w-4 text-primary shrink-0" /> : <FileText className="h-4 w-4 text-primary shrink-0" />}
                        Attachment ready: <span className="font-bold text-primary">{getFileName(attachment)}</span>
                      </span>
                      <button onClick={() => setAttachment(null)} className="text-muted-foreground hover:text-foreground p-1 hover:bg-muted/50 rounded-full">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Chat Input */}
              <form onSubmit={handleSendMessage} className="p-4 border-t border-border/60 bg-card/90 flex items-center gap-3 relative z-10">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                />
                
                {/* File picker */}
                <Button 
                  type="button" 
                  size="icon" 
                  variant="ghost" 
                  onClick={() => fileInputRef.current?.click()} 
                  className="h-10 w-10 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-full transition-all duration-300"
                >
                  <Paperclip className="h-4.5 w-4.5" />
                </Button>

                <Input
                  required={!attachment}
                  value={text}
                  onChange={handleInputChange}
                  placeholder={
                    editingMessage 
                      ? "Edit your message..." 
                      : replyingTo 
                      ? `Reply to @${replyingTo.senderName}...` 
                      : `Send a message to #${selectedChannel.name}`
                  }
                  className="flex-1 bg-muted/40 border-border/60 focus:border-primary/50 focus:ring-1 focus:ring-primary/20 rounded-xl"
                />

                {/* Emoji picker toggle */}
                <Button 
                  type="button" 
                  size="icon" 
                  variant="ghost" 
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)} 
                  className={`h-10 w-10 rounded-full transition-all duration-300 ${
                    showEmojiPicker 
                      ? 'text-primary bg-primary/10' 
                      : 'text-muted-foreground hover:text-primary hover:bg-primary/10'
                  }`}
                >
                  <Smile className="h-4.5 w-4.5" />
                </Button>

                <Button type="submit" size="icon" className="h-10 w-10 bg-primary hover:bg-primary/90 rounded-full shadow-lg hover:shadow-primary/25 transition-all duration-300">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-xs text-muted-foreground space-y-3">
              <Hash className="h-12 w-12 text-muted/20 animate-pulse" />
              <p className="font-semibold text-foreground">No Channel Selected</p>
              <p className="text-xxs">Select a channel from the left panel or click the '+' button to start a new chat.</p>
            </div>
          )}

        </section>

      </div>

      {/* CREATE CHANNEL MODAL */}
      <Dialog isOpen={isNewChannelOpen} onClose={() => setIsNewChannelOpen(false)} title="Create Chat Channel">
        <form onSubmit={handleCreateChannel} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Channel Name</label>
            <Input required value={newChannelName} onChange={e => setNewChannelName(e.target.value)} placeholder="marketing-sync" className="mt-1" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Channel Type</label>
              <select
                value={newChannelType}
                onChange={e => setNewChannelType(e.target.value)}
                className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="Public">Public (Anyone can join)</option>
                <option value="Private">Private (Members only)</option>
              </select>
            </div>
          </div>
          
          {/* Member selector */}
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Add Channel Members</label>
            <div className="mt-1 max-h-40 overflow-y-auto border border-border rounded-lg p-2 space-y-1.5 bg-muted/20">
              {employees.map(emp => (
                <div key={emp.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id={`member-${emp.id}`}
                    checked={selectedMemberIds.includes(emp.id)}
                    onChange={() => toggleMemberSelection(emp.id)}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <label htmlFor={`member-${emp.id}`} className="text-xs font-semibold text-foreground cursor-pointer">
                    {emp.firstName} {emp.lastName} ({emp.email})
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setIsNewChannelOpen(false)}>Cancel</Button>
            <Button type="submit">Create Channel</Button>
          </div>
        </form>
      </Dialog>

    </Layout>
  );
}
