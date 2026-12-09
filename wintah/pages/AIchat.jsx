import {usesSate} from 'react';
import {Textarea} from '@/components/ui/textarea';
import {Button} from '@/components/ui/button';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const AIChat = () => {
    const [message, setMessage] = useState("");
    const [chatHistory, setChatHistory] = useState([]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!message.trim()) return;

        try {
            setAnswer("");
            const response = await API.post("/ai/ask", { prompt: message });
            const data = await response.json();
            setAnswer(data.answer);
        } catch(error) {
            console.error("Error submitting message:", error);
        }
    };

    return (
        <div>
            <h1>AI Assistant</h1>
            <form onSubmit={handleSubmit}>
                <Textarea row={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Type your message here..."> </Textarea>
                <Button type="submit">ASK AI</Button>
            </form>
            {answer && (
                <div>
                    <h1>AI Response</h1>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {answer}
                    </ReactMarkdown>
                </div>
            )}
        </div>
    )
};

export default AIChat;